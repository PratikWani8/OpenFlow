export const REVIEW_QUEUE_STORAGE_KEY = "openflow.study.review-queue.v1";
export const REVIEW_INTERVALS = [3, 7, 21, 45] as const;

export type ReviewRating = "again" | "remembered";

export interface ReviewEntry {
  id: string;
  dueDate: string; // Local calendar date YYYY-MM-DD
  streak: number;
}

export function localDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function addDays(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const next = new Date(y, m - 1, d + days);
  return localDateString(next);
}

export function scheduleReview(
  entry: ReviewEntry,
  rating: ReviewRating,
  today: string = localDateString(),
): ReviewEntry {
  if (rating === "again") {
    return {
      id: entry.id,
      streak: 0,
      dueDate: addDays(today, 1),
    };
  }
  const interval = REVIEW_INTERVALS[Math.min(entry.streak, REVIEW_INTERVALS.length - 1)];
  return {
    id: entry.id,
    streak: entry.streak + 1,
    dueDate: addDays(today, interval),
  };
}

/** Start with missed quizzes only. Early retries never change the schedule. */
export function recordQuizReview(
  knownIds: Set<string>,
  id: string,
  correct: boolean,
  today = localDateString(),
): { dueDate?: string; warning: string } {
  if (!knownIds.has(id)) return { warning: "" };
  const { entries, warning } = loadReviewQueue(knownIds);
  if (warning) return { warning };
  const previous = entries.find(entry => entry.id === id);
  if (!previous && correct) return { warning: "" };
  if (previous && previous.dueDate > today) {
    return { dueDate: previous.dueDate, warning: "" };
  }
  const next = scheduleReview(
    previous ?? { id, streak: 0, dueDate: today },
    correct ? "remembered" : "again",
    today,
  );
  const updated = previous
    ? entries.map(entry => entry.id === id ? next : entry)
    : [...entries, next];
  const error = saveReviewQueue(updated);
  return error ? { warning: error } : { dueDate: next.dueDate, warning: "" };
}

function isValidDateString(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
}

export function parseReviewQueue(raw: string | null, knownIds: Set<string>): ReviewEntry[] {
  if (!raw) return [];
  const parsed: unknown = JSON.parse(raw);
  if (!parsed || typeof parsed !== "object") return [];
  const list = Array.isArray(parsed)
    ? parsed
    : (parsed as { version?: unknown; entries?: unknown }).version === 1 &&
        Array.isArray((parsed as { entries?: unknown }).entries)
      ? (parsed as { entries: unknown[] }).entries
      : [];
  const seen = new Set<string>();
  const valid: ReviewEntry[] = [];
  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const candidate = item as Record<string, unknown>;
    if (
      typeof candidate.id === "string" &&
      knownIds.has(candidate.id) &&
      !seen.has(candidate.id) &&
      isValidDateString(candidate.dueDate) &&
      typeof candidate.streak === "number" &&
      Number.isInteger(candidate.streak) &&
      candidate.streak >= 0
    ) {
      seen.add(candidate.id);
      valid.push({
        id: candidate.id,
        dueDate: candidate.dueDate,
        streak: candidate.streak,
      });
    }
  }
  return valid;
}

export function loadReviewQueue(knownIds: Set<string>): {
  entries: ReviewEntry[];
  warning: string;
} {
  try {
    const raw = window.localStorage.getItem(REVIEW_QUEUE_STORAGE_KEY);
    return { entries: parseReviewQueue(raw, knownIds), warning: "" };
  } catch {
    return {
      entries: [],
      warning: "Review queue could not be loaded from this browser.",
    };
  }
}

export function saveReviewQueue(entries: ReviewEntry[]): string {
  try {
    window.localStorage.setItem(
      REVIEW_QUEUE_STORAGE_KEY,
      JSON.stringify({ version: 1, entries }),
    );
    return "";
  } catch {
    return "Could not save review queue. Check browser storage.";
  }
}

export function rateReviewEntry(
  current: ReviewEntry[],
  expected: ReviewEntry,
  rating: ReviewRating,
  today: string = localDateString(),
): { entries: ReviewEntry[]; stale: boolean } {
  const existing = current.find((entry) => entry.id === expected.id);
  if (
    !existing ||
    existing.dueDate !== expected.dueDate ||
    existing.streak !== expected.streak ||
    existing.dueDate > today
  ) {
    return { entries: current, stale: true };
  }
  return {
    entries: current.map((entry) =>
      entry.id === expected.id ? scheduleReview(entry, rating, today) : entry,
    ),
    stale: false,
  };
}

export function removeReviewEntry(
  current: ReviewEntry[],
  expected: ReviewEntry,
): { entries: ReviewEntry[]; stale: boolean } {
  const existing = current.find((entry) => entry.id === expected.id);
  if (
    !existing ||
    existing.dueDate !== expected.dueDate ||
    existing.streak !== expected.streak
  ) {
    return { entries: current, stale: true };
  }
  return {
    entries: current.filter((entry) => entry.id !== expected.id),
    stale: false,
  };
}

export function mutateReviewQueue(
  knownIds: Set<string>,
  fallbackEntries: ReviewEntry[],
  mutator: (current: ReviewEntry[]) => { entries: ReviewEntry[]; stale?: boolean },
  hasPendingUnsaved: boolean = false,
): { entries: ReviewEntry[]; warning: string; saved: boolean; stale: boolean } {
  const loaded = hasPendingUnsaved ? { entries: fallbackEntries, warning: "" } : loadReviewQueue(knownIds);
  const base = loaded.warning ? fallbackEntries : loaded.entries;
  const result = mutator(base);
  if (result.stale) {
    return {
      entries: base,
      warning: "This exercise was updated in another tab. Refreshed to the latest schedule.",
      saved: true,
      stale: true,
    };
  }
  const saveWarning = saveReviewQueue(result.entries);
  return {
    entries: result.entries,
    warning: saveWarning || loaded.warning,
    saved: saveWarning === "",
    stale: false,
  };
}

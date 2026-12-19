"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { catalog } from "@/lib/catalog";
import { useAccount } from "@/lib/account";
import {
  loadReviewQueue,
  localDateString,
  mutateReviewQueue,
  rateReviewEntry,
  removeReviewEntry,
  type ReviewEntry,
  type ReviewRating,
} from "@/lib/review-queue";
import styles from "./GuestReviewQueue.module.css";

export default function GuestReviewQueue() {
  const { user, loading } = useAccount();
  const knownIds = useMemo(() => new Set(catalog.map((q) => q.id)), []);
  const byId = useMemo(() => new Map(catalog.map((q) => [q.id, q])), []);
  const [entries, setEntries] = useState<ReviewEntry[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [warning, setWarning] = useState("");
  const [hasPendingUnsaved, setHasPendingUnsaved] = useState(false);
  const [selectedId, setSelectedId] = useState("");
  const [today, setToday] = useState(() => localDateString());

  useEffect(() => {
    if (loading || user) return;
    const sync = () => {
      const result = loadReviewQueue(knownIds);
      setEntries(result.entries);
      setWarning(result.warning);
      setLoaded(true);
    };
    sync();
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === "openflow.study.review-queue.v1") {
        sync();
      }
    };
    const timer = window.setInterval(() => setToday(localDateString()), 60000);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.clearInterval(timer);
    };
  }, [loading, user, knownIds]);

  if (loading || user) {
    return null;
  }

  const queuedIds = new Set(entries.map((e) => e.id));
  const available = catalog.filter((q) => !queuedIds.has(q.id));
  const activeSelection =
    selectedId && !queuedIds.has(selectedId) ? selectedId : (available[0]?.id ?? "");

  function addExercise() {
    if (!activeSelection) return;
    const currentDate = localDateString();
    const result = mutateReviewQueue(
      knownIds,
      entries,
      (current) => ({
        entries: current.some((e) => e.id === activeSelection)
          ? current
          : [...current, { id: activeSelection, dueDate: currentDate, streak: 0 }],
      }),
      hasPendingUnsaved,
    );
    setEntries(result.entries);
    setWarning(result.warning);
    setHasPendingUnsaved(!result.saved);
  }

  function rateExercise(expected: ReviewEntry, rating: ReviewRating) {
    const currentDate = localDateString();
    const result = mutateReviewQueue(
      knownIds,
      entries,
      (current) => rateReviewEntry(current, expected, rating, currentDate),
      hasPendingUnsaved,
    );
    setEntries(result.entries);
    setWarning(result.warning);
    setHasPendingUnsaved(!result.saved);
  }

  function removeExercise(expected: ReviewEntry) {
    const result = mutateReviewQueue(
      knownIds,
      entries,
      (current) => removeReviewEntry(current, expected),
      hasPendingUnsaved,
    );
    setEntries(result.entries);
    setWarning(result.warning);
    setHasPendingUnsaved(!result.saved);
  }

  const dueEntries = entries.filter((e) => e.dueDate <= today);
  const upcomingEntries = entries.filter((e) => e.dueDate > today);

  return (
    <section className="feedback" aria-label="Guest review queue">
      <h2>Review queue (spaced repetition)</h2>
      <p>
        Missed guest practice quizzes appear here automatically on this browser.{" "}
        <strong>Again</strong> schedules tomorrow and resets the streak;{" "}
        <strong>Remembered</strong> schedules the next review in 3, 7, 21, then 45 days.
        Retrying early keeps the same review date.
      </p>
      {warning && <p role="status">{warning}</p>}

      <div className={styles.controls}>
        <label htmlFor="review-queue-select">Add exercise to review queue</label>
        <div className={styles.controlRow}>
          <select
            id="review-queue-select"
            disabled={!loaded || available.length === 0}
            value={activeSelection}
            onChange={(event) => setSelectedId(event.target.value)}
          >
            {available.length === 0 ? (
              <option value="">All exercises are in your queue</option>
            ) : (
              available.map((q) => (
                <option key={q.id} value={q.id}>
                  {q.title} · {q.track}
                </option>
              ))
            )}
          </select>
          <button
            type="button"
            disabled={!loaded || !activeSelection}
            onClick={addExercise}
          >
            Add to queue
          </button>
        </div>
      </div>

      <h3>Due today ({dueEntries.length})</h3>
      {dueEntries.length ? (
        <ul className={styles.list} aria-label="Due review exercises">
          {dueEntries.map((entry) => {
            const q = byId.get(entry.id);
            if (!q) return null;
            return (
              <li key={entry.id} className={styles.item}>
                <div className={styles.meta}>
                  <Link href={"/practice/" + q.id}>{q.title}</Link>
                  <small>
                    {q.track} · Streak {entry.streak} · Due {entry.dueDate}
                  </small>
                </div>
                <div className={styles.actions}>
                  <button
                    type="button"
                    onClick={() => rateExercise(entry, "remembered")}
                  >
                    Remembered
                  </button>
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => rateExercise(entry, "again")}
                  >
                    Again
                  </button>
                  <button
                    type="button"
                    className="secondary"
                    aria-label={"Remove from review queue: " + q.title}
                    onClick={() => removeExercise(entry)}
                  >
                    Remove
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p>No exercises due today.</p>
      )}

      <h3>Scheduled ({upcomingEntries.length})</h3>
      {upcomingEntries.length ? (
        <ul className={styles.list} aria-label="Scheduled review exercises">
          {upcomingEntries.map((entry) => {
            const q = byId.get(entry.id);
            if (!q) return null;
            return (
              <li key={entry.id} className={styles.item}>
                <div className={styles.meta}>
                  <Link href={"/practice/" + q.id}>{q.title}</Link>
                  <small>
                    {q.track} · Streak {entry.streak} · Due {entry.dueDate}
                  </small>
                </div>
                <div className={styles.actions}>
                  <button
                    type="button"
                    className="secondary"
                    aria-label={"Remove from review queue: " + q.title}
                    onClick={() => removeExercise(entry)}
                  >
                    Remove
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p>No upcoming exercises scheduled.</p>
      )}
    </section>
  );
}

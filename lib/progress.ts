"use client";

import { useEffect, useState } from "react";
import { auth, useAccount } from "./account";
import { accountToday, readReviews } from "./account-reviews";
import { catalog, getExerciseById, isDrill } from "./catalog";
import { isGuestProgressKey, readGuestAnswers, writeGuestAnswer } from "./guest-progress";

import { loadReviewQueue, localDateString, recordQuizReview, REVIEW_QUEUE_STORAGE_KEY } from "./review-queue";

const exerciseIds = catalog.map(question => question.id);
const knownIds = new Set(exerciseIds);
type Answers = Record<string, number | true>;

function validAnswers(saved: unknown): Answers {
  const answers: Answers = {};
  if (!saved || typeof saved !== "object") return answers;
  for (const q of catalog) {
    const value = (saved as Record<string, unknown>)[q.id];
    if (
      isDrill(q)
        ? value === true
        : typeof value === "number" &&
          Number.isInteger(value) &&
          value >= 0 &&
          value < q.options.length
    ) {
      answers[q.id] = value as number | true;
    }
  }
  return answers;
}

export function useProgress(reviewId?: string) {
  const [reviewDate, setReviewDate] = useState<string>();
  const { user, loading } = useAccount();
  const learner = user?.id;
  const [retry, setRetry] = useState(0);
  const [answers, setAnswers] = useState<Answers>({});
  const [ready, setReady] = useState(false);
  const [warning, setWarning] = useState("");
  useEffect(() => {
    if (loading) return;
    setReviewDate(undefined);
    if (learner && auth) {
      let active = true;
      setReady(false);
      setWarning("");
      const client = auth;
      async function loadAccount(learner: string) {
        const [answersResult, reviews] = await Promise.all([
          client.from("practice_answers").select("exercise_id,answer").eq("learner_id", learner),
          reviewId ? readReviews(learner, reviewId) : Promise.resolve([]),
        ]);
        if (!active) return;
        if (answersResult.error) throw answersResult.error;
        setReviewDate(reviews[0]?.date);
        setAnswers(validAnswers(Object.fromEntries(answersResult.data.map(row => [row.exercise_id, row.answer]))));
        setReady(true);
      }
      loadAccount(learner).catch(() => {
        if (active) setWarning("Could not load your saved progress. Please retry.");
      });
      return () => { active = false; };
    }
    function sync() {
      try {
        setAnswers(validAnswers(readGuestAnswers(localStorage, exerciseIds)));
        const queue = reviewId ? loadReviewQueue(knownIds) : undefined;
        setReviewDate(queue?.entries.find(entry => entry.id === reviewId)?.dueDate);
        setWarning(queue?.warning ?? "");
      } catch {
        setWarning("Saved progress is unavailable in this browser.");
      }
      setReady(true);
    }
    sync();
    const onStorage = (e: StorageEvent) => {
      if (isGuestProgressKey(e.key) || (reviewId && e.key === REVIEW_QUEUE_STORAGE_KEY)) sync();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [learner, loading, retry, reviewId]);
  async function record(id: string, value?: number | true) {
    if (!ready || loading) return;
    if (learner && auth) {
      setReady(false);
      try {
        const table = auth.from("practice_answers");
        const quiz = id === reviewId ? getExerciseById(id) : undefined;
        if (typeof value === "number" && quiz && !isDrill(quiz)) {
          const { data, error } = await auth.rpc("record_practice_quiz", {
            p_learner: learner, p_exercise: id, p_choice: value, p_correct: value === quiz.answer,
          });
          if (error) throw error;
          setReviewDate(typeof data === "string" ? data : undefined);
        } else {
          const { error } = value === undefined
            ? await table.delete().eq("learner_id", learner).eq("exercise_id", id)
            : await table.upsert({ learner_id: learner, exercise_id: id, answer: value });
          if (error) throw error;
        }
        setWarning("");
        setAnswers(previous => {
          const next = { ...previous };
          if (value === undefined) delete next[id];
          else next[id] = value;
          return next;
        });
      } catch {
        setWarning("Could not save this answer. Please try again.");
      } finally {
        setReady(true);
      }
      return;
    }
    try {
      writeGuestAnswer(localStorage, id, value);
      setAnswers(validAnswers(readGuestAnswers(localStorage, exerciseIds)));
      const quiz = !loading && !learner && id === reviewId && typeof value === "number" ? getExerciseById(id) : undefined;
      if (quiz && !isDrill(quiz)) {
        const result = recordQuizReview(knownIds, id, value === quiz.answer);
        setReviewDate(result.dueDate);
        setWarning(result.warning);
      } else {
        setWarning("");
      }
    } catch {
      setAnswers(previous => {
        const next = { ...previous };
        if (value === undefined) delete next[id];
        else next[id] = value;
        return next;
      });
      setWarning(
        "Progress is available for this page only. Browser storage is unavailable.",
      );
    }
  }
  const currentDate = !loading && reviewId ? reviewDate : undefined;
  const reviewDue = currentDate !== undefined && currentDate <= (learner ? accountToday() : localDateString());
  return { answers, ready, record, warning, reviewDue, reviewDate: currentDate, accountReview: Boolean(learner), retryLoad: () => setRetry(n => n + 1) };
}

"use client";
import { useEffect, useState } from "react";

export function AccountProvider({ children }) { return children; }
export function AccountLink() { return null; }
export function useAccount() {
  const [loading, setLoading] = useState(true);
  useEffect(() => setLoading(false), []);
  return { loading, user: !loading && location.search === "?signed-in" ? { id: "learner-1", email: "test@example.com" } : null };
}

function request(method) {
  return new Promise((resolve, reject) => {
    window.finishRequest = outcome => {
      if (outcome === "reject") reject(new Error("private diagnostic"));
      else resolve({ error: outcome === "error" ? { message: "Please wait before retrying." } : null });
    };
    window.lastMethod = method;
  });
}

function studyQuery() {
  const input = { where: {}, op: "read" };
  async function execute() {
    return (await fetch("/fixture-study", { method: "POST", body: JSON.stringify(input) })).json();
  }
  const builder = {
    eq(k, v) { input.where[k] = v; return builder; },
    like(k, v) { input.where[k] = v; return builder; },
    update(row) { input.op = "update"; input.row = row; return builder; },
    insert(row) { input.op = "insert"; input.row = row; return builder; },
    delete() { input.op = "delete"; return builder; },
    select() { return input.op === "read" ? builder : execute(); },
    order() { return builder; },
    range() { return execute(); },
  };
  return builder;
}

async function fixtureReview(input) {
  return (await fetch("/fixture-reviews", { method: "POST", body: JSON.stringify(input) })).json();
}

function from(table) {
  if (table === "practice_reviews") {
    const where = {};
    const builder = {
      select() { return builder; },
      eq(k, v) { where[k] = v; return builder; },
      order() { return builder; },
      then(resolve, reject) { return fixtureReview({ where }).then(resolve, reject); },
    };
    return builder;
  }
  if (table === "study_items") return studyQuery();
  return { select: () => ({ eq: (column, learner) => {
    if (column !== "learner_id" || learner !== "learner-1") throw new Error("Missing learner scope");
    if (table === "practice_answers" && location.pathname.startsWith("/practice/")) return fixtureReview({ answers: true });
    if (table === "practice_answers") return Promise.resolve({ data: [], error: null });
    if (table !== "achievement_evidence") throw new Error("Unknown table");
    return { in: async (field, ids) => {
      if (field !== "exercise_id") throw new Error("Missing quiz filter");
      const response = await fetch("/fixture-evidence");
      if (!response.ok) return { data: null, error: new Error("Unavailable") };
      const rows = await response.json();
      return { data: rows.filter(row => ids.includes(row.exercise_id)), error: null };
    } };
  } }) };
}

export const auth = { from, rpc: (name, args) => fixtureReview({ name, args }), auth: {
  signInWithOtp: () => request("email"),
  signInWithOAuth: ({ provider, options }) => {
    if (options.redirectTo !== location.origin + "/account") throw new Error("Unexpected OAuth destination");
    return request(provider);
  },
  signOut: () => request("logout"),
} };

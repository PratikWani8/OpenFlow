"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAccount } from "@/lib/account";
import { accountToday, readReviews } from "@/lib/account-reviews";

export default function AccountReviews() {
  const { user, loading } = useAccount();
  const learner = user?.id;
  const [rows, setRows] = useState<Awaited<ReturnType<typeof readReviews>>>();
  const [failed, setFailed] = useState(false);
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    if (!learner || loading) return;
    let active = true;
    setFailed(false);
    setRows(undefined);
    readReviews(learner).then(result => {
      if (active) setRows(result);
    }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [learner, loading, refresh]);

  if (!learner || loading) return null;
  const today = accountToday();
  const due = rows?.filter(row => row.date <= today);
  return <section className="feedback" aria-label="Account reviews">
    <h2>Quiz reviews</h2>
    {failed ? <p role="status">Could not load reviews. <button onClick={() => setRefresh(n => n + 1)}>Retry reviews</button></p>
      : !rows || !due ? <p role="status">Loading reviews…</p>
      : due.length ? <>
        <p>{due.length} due · Answer from memory to schedule the next review.</p>
        <ul>{due.map(({ question }) => <li key={question.id}>
          <Link href={"/practice/" + question.id}>{question.title}</Link>
        </li>)}</ul>
      </> : <p>{rows.length ? "Next review · " + rows[0].date + " (UTC)" : "Missed practice quizzes will appear here tomorrow (UTC)."}</p>}
    {!failed && rows && <button className="secondary" onClick={() => setRefresh(n => n + 1)}>Refresh reviews</button>}
  </section>;
}

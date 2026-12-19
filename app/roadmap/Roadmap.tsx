"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useStudyItems } from "@/lib/study-items";
import { useAccount } from "@/lib/account";
import { createPlan, durations, readPlan, schedule, type Duration, type Plan, type Result } from "./plan";
import styles from "./roadmap.module.css";

export default function Roadmap({ result }: { result?: Result }) {
  const { user, loading } = useAccount();
  const storageKey = "openflow.roadmap.v1:" + (user?.id ?? "guest");
  return loading ? null : <Planner key={storageKey} storageKey={storageKey} learner={user?.id} result={result} />;
}

function Planner({ storageKey, result, learner }: { storageKey: string; result?: Result; learner?: string }) {
  const cloud = useStudyItems(learner, "roadmap");
  const item = cloud.items.get("roadmap");
  const [legacy, setLegacy] = useState<string | null>(null);
  const [plan, setPlan] = useState<Plan | null | undefined>();
  const [days, setDays] = useState<Duration>(7);
  const [warning, setWarning] = useState("");
  const [editing, setEditing] = useState(false);
  const [week, setWeek] = useState(0);
  const unavailable = "Changes are in memory only. Leaving this page may lose them.";

  useEffect(() => {
    if (!cloud.ready) return;
    function load() {
      try {
        const raw = item ? JSON.stringify(item.payload) : localStorage.getItem(storageKey);
        const saved = readPlan(raw);
        setLegacy(learner && !item && saved ? raw : null);
        setPlan(saved);
        setDays(saved?.days ?? 7);
        const nextDay = saved ? schedule(saved).find(s => !saved.done.includes(s.day))?.day : undefined;
        setWeek(Math.floor(((nextDay ?? 1) - 1) / 7));
        setWarning(raw !== null && !saved ? "This saved plan is invalid. Create a new one from your results." : "");
        setEditing(false);
      } catch {
        setPlan(null);
        setWarning(unavailable);
      }
    }
    load();
    if (learner) return;
    function sync(event: StorageEvent) {
      if (event.key === storageKey || event.key === null) load();
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [storageKey, learner, cloud.ready, cloud.items.size]);

  async function save(value: Plan) {
    if (learner) {
      if (!await cloud.write("roadmap", value, item?.revision)) return false;
      if (legacy) {
        try {
          if (localStorage.getItem(storageKey) === legacy) localStorage.removeItem(storageKey);
        } catch { /* Preserve the successful cloud write. */ }
        setLegacy(null);
      }
      setPlan(value);
      setWarning("");
      return true;
    }
    setPlan(value);
    try {
      localStorage.setItem(storageKey, JSON.stringify(value));
      setWarning("");
    } catch { setWarning(unavailable); }
    return true;
  }

  if (!cloud.ready && cloud.error) return <p role="alert">{cloud.error} <button onClick={cloud.refresh}>Retry roadmap</button></p>;
  if (!cloud.ready || plan === undefined) return <p>Loading roadmap…</p>;
  const sessions = plan ? schedule(plan) : [];
  const pending = sessions.find(s => !plan?.done.includes(s.day));
  const attempted = result && result.skipped < result.total;

  return <section className={styles.box} aria-label="Preparation roadmap">
    <h2>Preparation roadmap</h2>
    {cloud.error && <p role="alert">{cloud.error} <button onClick={cloud.refresh}>Reload roadmap</button></p>}
    {legacy && plan && <p>This older plan is only on this browser. <button disabled={cloud.busy} onClick={() => save(plan)}>Save plan to account</button></p>}
    {learner && item && <small>Saved to your account · Reopen to see changes from another device.</small>}
    {warning && <p role="alert">{warning}</p>}
    {!result && !plan && <p>Finish the <Link href="/readiness">readiness assessment</Link> to build your plan.</p>}
    {result && !attempted && <p>No questions attempted. Answer at least one question on a retake to personalize a plan.</p>}
    {result && attempted && (!plan || editing) && <>
      <p>Start with your most frequent mistakes, then check skipped topics. Revisit priorities between new exercises and finish with a reassessment.</p>
      <fieldset className={styles.options}>
        <legend>Choose a study period</legend>
        {durations.map(n => <button key={n} aria-pressed={days === n}
          className={days === n ? undefined : "secondary"} onClick={() => setDays(n)}>{n} days</button>)}
      </fieldset>
      <p>Allow 25 minutes per practice day and 35 minutes for the final assessment. {learner ? "This plan saves to your private account." : "This plan stays in this browser."}</p>
      {plan && <p>This replaces your saved plan and clears its checkmarks.</p>}
      <button disabled={cloud.busy} onClick={async () => {
        if (!await save(createPlan(result, days, Date.now()))) return;
        setWeek(0);
        setEditing(false);
      }}>{plan ? "Confirm replacement" : "Create roadmap"}</button>{" "}
      {plan && <button className="secondary" onClick={() => setEditing(false)}>Cancel</button>}
    </>}
    {plan && !editing && <>
      <div className={styles.row}>
        <strong>{plan.days}-day plan</strong>
        <span role="status">{plan.done.length} of {plan.days} days complete</span>
      </div>
      <progress aria-label="Roadmap completion" value={plan.done.length} max={plan.days} />
      {pending ? <div className={styles.nextSession}>
        <div>
          <strong>Next up · Day {pending.day} — {pending.title}</strong>
          <p>{pending.minutes} min · {pending.task}</p>
        </div>
        <Link className={styles.sessionLink} href={pending.href} prefetch={false}>
          Start next session
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
        </Link>
      </div> :
        <div className={styles.nextSession}>
          <p>Plan complete. Compare your reasoning with your first attempt and choose what to practise next.</p>
          <Link className={styles.sessionLink} href="/study" prefetch={false}>Continue reviewing</Link>
        </div>}
      {plan.days > 7 && <div className={styles.row} role="group" aria-label="Study weeks">
        {Array.from({ length: Math.ceil(plan.days / 7) }, (_, i) =>
          <button key={i} className={week === i ? undefined : "secondary"} aria-pressed={week === i}
            onClick={() => setWeek(i)}>Week {i + 1}</button>)}
      </div>}
      <ol start={week * 7 + 1} className={styles.list}>
        {sessions.slice(week * 7, week * 7 + 7).map(s => {
          const checked = plan.done.includes(s.day);
          return <li key={s.day} className={checked ? styles.complete : undefined}>
            <small>Day {s.day} · {s.minutes} min</small>
            <h3>{s.title}</h3>
            <small>{s.reason}</small>
            <p>{s.task}</p>
            <div className={styles.row}>
              <Link prefetch={false} href={s.href}>{s.action}</Link>
              <label><input type="checkbox" disabled={cloud.busy || !!legacy} aria-label={"Complete day " + s.day} checked={checked}
                onChange={() => save({ ...plan, done: checked ? plan.done.filter(n => n !== s.day) : [...plan.done, s.day] })} />
                {checked ? "Done" : "Mark done"}</label>
            </div>
          </li>;
        })}
      </ol>
      <p>Completion is self-reported. New assessments leave this plan unchanged.</p>
      {result && !warning && <p><Link href="/roadmap">Open saved roadmap</Link></p>}
      {result && attempted && <button className="secondary" onClick={() => setEditing(true)}>Build from this result</button>}
    </>}
  </section>;
}

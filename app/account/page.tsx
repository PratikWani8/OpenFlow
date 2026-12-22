"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { auth, useAccount } from "@/lib/account";

const labels = { google: "Google", github: "GitHub" } as const;
type Provider = keyof typeof labels;

function useProviders(enabled: boolean) {
  const [providers, setProviders] = useState<Provider[]>([]);
  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if (!enabled || !url || !key) return;
    // Only cache the public provider list. Revalidate on every visit.
    const cacheKey = "openflow.providers.v1:" + url;
    try {
      const cached = JSON.parse(sessionStorage.getItem(cacheKey) ?? "null");
      const age = Date.now() - cached?.time;
      if (age >= 0 && age < 60_000 && Array.isArray(cached.providers)) {
        setProviders((["google", "github"] as const).filter(name =>
          cached.providers.includes(name) && (name === "github"
            ? process.env.NEXT_PUBLIC_GITHUB_SIGN_IN
            : process.env.NEXT_PUBLIC_GOOGLE_SIGN_IN) !== "false"));
      }
    } catch { /* Storage is optional. */ }
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 5000);
    async function discover(base: string, publishableKey: string) {
      try {
        const response = await fetch(new URL("/auth/v1/settings", base), {
          headers: { apikey: publishableKey },
          credentials: "omit",
          redirect: "error",
          signal: controller.signal,
        });
        if (!response.ok) return;
        const settings = await response.json();
        const available: Provider[] = [];
        if (settings?.external?.google === true && process.env.NEXT_PUBLIC_GOOGLE_SIGN_IN !== "false") available.push("google");
        if (settings?.external?.github === true && process.env.NEXT_PUBLIC_GITHUB_SIGN_IN !== "false") available.push("github");
        if (controller.signal.aborted) return;
        setProviders(available);
        try {
          sessionStorage.setItem(cacheKey, JSON.stringify({ time: Date.now(), providers: available }));
        } catch { /* Private browsing can block storage. */ }
      } catch {
        // Email and guest practice remain available if discovery fails.
      } finally {
        window.clearTimeout(timeout);
      }
    }
    void discover(url, key);
    return () => { controller.abort(); window.clearTimeout(timeout); };
  }, [enabled]);
  return providers;
}

export default function AccountPage() {
  const { user, loading } = useAccount();
  const providers = useProviders(Boolean(auth) && !user);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const [redirecting, setRedirecting] = useState<Provider | null>(null);
  useEffect(() => {
    if (!redirecting) return;
    function reset() {
      setRedirecting(null);
      setBusy(false);
    }
    window.addEventListener("pageshow", reset);
    const timer = window.setTimeout(() => {
      reset();
      setMessage("Sign-in is taking longer than expected. Please try again.");
    }, 15000);
    return () => {
      window.removeEventListener("pageshow", reset);
      window.clearTimeout(timer);
    };
  }, [redirecting]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!auth || busy) return;
    setBusy(true);
    setMessage("");
    try {
      const { error } = await auth.auth.signInWithOtp({
        email: email.trim(),
        options: { emailRedirectTo: window.location.origin + "/account" },
      });
      setMessage(error ? error.message : "Check your inbox and open the sign-in link in this browser.");
    } catch {
      setMessage("We couldn’t send the sign-in link. Please try again.");
    } finally { setBusy(false); }
  }
  async function provider(action: Provider | "logout") {
    if (!auth || busy) return;
    setBusy(true);
    setMessage("");
    try {
      if (action === "logout") {
        const { error } = await auth.auth.signOut({ scope: "local" });
        setMessage(error?.message ?? "");
      } else {
        setRedirecting(action);
        const { data, error } = await auth.auth.signInWithOAuth({
          provider: action, options: { redirectTo: window.location.origin + "/account" },
        });
        // Keep the button disabled while the browser leaves OpenFlow.
        if (!error && data?.url) return;
        setMessage(error?.message ?? "");
      }
    } catch {
      setMessage(action === "logout"
        ? "We couldn’t sign you out. Please try again."
        : `We couldn’t start ${labels[action]} sign-in. Please try again.`);
    }
    setRedirecting(null);
    setBusy(false);
  }
  return <main className="wrap narrow"><h1>{user ? "Your account" : "Sign in to OpenFlow"}</h1>
    {loading ? <p>Checking session…</p> : !auth ? <p>Account sign-in is awaiting setup. <Link href="/dashboard">Continue with guest practice</Link>.</p> : user ? <>
      <p>Signed in as <strong>{user.email ?? user.user_metadata.user_name}</strong>.</p>
      <p><Link href="/dashboard">Open my dashboard →</Link></p>
      <button disabled={busy} onClick={() => provider("logout")}>Sign out of this browser</button>
    </> : <><p>Save your exercises across devices and pick up where you left off.</p>
      {providers.length > 0 && <div className="signin" role="group" aria-label="Social sign-in">
        {providers.map(name => <button key={name} type="button" className="secondary"
          aria-label={`Continue with ${labels[name]}`} aria-busy={redirecting === name}
          disabled={busy} onClick={() => provider(name)}>
          {name === "github" && <svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" width="20" height="20" fill="currentColor" style={{ verticalAlign: "middle", marginRight: 8 }} viewBox="0 0 16 16"><path d="M6.766 11.328c-2.063-.25-3.516-1.734-3.516-3.656 0-.781.281-1.625.75-2.188-.203-.515-.172-1.609.063-2.062.625-.078 1.468.25 1.968.703.594-.187 1.219-.281 1.985-.281.765 0 1.39.094 1.953.265.484-.437 1.344-.765 1.969-.687.218.422.25 1.515.046 2.047.5.593.766 1.39.766 2.203 0 1.922-1.453 3.375-3.547 3.64.531.344.89 1.094.89 1.954v1.625c0 .468.391.734.86.547C13.781 14.359 16 11.53 16 8.03 16 3.61 12.406 0 7.984 0 3.563 0 0 3.61 0 8.031a7.88 7.88 0 0 0 5.172 7.422c.422.156.828-.125.828-.547v-1.25c-.219.094-.5.156-.75.156-1.031 0-1.64-.562-2.078-1.609-.172-.422-.36-.672-.719-.719-.187-.015-.25-.093-.25-.187 0-.188.313-.328.625-.328.453 0 .844.281 1.25.86.313.452.64.655 1.031.655s.641-.14 1-.5c.266-.265.47-.5.657-.656"/></svg>}
          {redirecting === name ? `Connecting to ${labels[name]}…` : `Continue with ${labels[name]}`}
        </button>)}
      </div>}
      <form className="signin" onSubmit={submit}><label htmlFor="email">Email address</label>
        <input id="email" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} />
        <button disabled={busy}>Email me a sign-in link</button>
      </form>
      <p><Link href="/dashboard">Practice as a guest</Link></p>
    </>}<p role="status" aria-atomic="true">{message}</p></main>;
}

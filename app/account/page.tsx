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
        if (!controller.signal.aborted) setProviders(available);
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
  const providers = useProviders(Boolean(auth) && !loading && !user);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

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
      const { error } = action === "logout"
        ? await auth.auth.signOut({ scope: "local" })
        : await auth.auth.signInWithOAuth({ provider: action, options: { redirectTo: window.location.origin + "/account" } });
      setMessage(error?.message ?? "");
    } catch {
      setMessage(action === "logout"
        ? "We couldn’t sign you out. Please try again."
        : `We couldn’t start ${labels[action]} sign-in. Please try again.`);
    } finally { setBusy(false); }
  }
  return <main className="wrap narrow"><h1>{user ? "Your account" : "Sign in to OpenFlow"}</h1>
    {loading ? <p>Checking session…</p> : !auth ? <p>Account sign-in is awaiting setup. <Link href="/dashboard">Continue with guest practice</Link>.</p> : user ? <>
      <p>Signed in as <strong>{user.email ?? user.user_metadata.user_name}</strong>.</p>
      <p><Link href="/dashboard">Open my dashboard →</Link></p>
      <button disabled={busy} onClick={() => provider("logout")}>Sign out of this browser</button>
    </> : <><p>Save your exercises across devices and pick up where you left off.</p>
      {providers.length > 0 && <div className="signin" role="group" aria-label="Social sign-in">
        {providers.map(name => <button key={name} type="button" className="secondary"
          disabled={busy} onClick={() => provider(name)}>
          Continue with {labels[name]}
        </button>)}
      </div>}
      <form className="signin" onSubmit={submit}><label htmlFor="email">Email address</label>
        <input id="email" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} />
        <button disabled={busy}>Email me a sign-in link</button>
      </form>
      <p><Link href="/dashboard">Practice as a guest</Link></p>
    </>}<p role="status" aria-atomic="true">{message}</p></main>;
}

"use client";

import Link from "next/link";
import { signIn } from "next-auth/react";
import { FormEvent, Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    const values = new FormData(event.currentTarget);
    try {
      const result = await signIn("credentials", {
        redirect: false, email: values.get("email"), password: values.get("password"),
      });
      if (!result || result.error) throw new Error("Invalid email or password.");
      const requested = params.get("callbackUrl");
      const path = requested?.startsWith("/") && !requested.startsWith("//") ? requested : "/";
      router.replace(path);
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Sign-in failed.");
    } finally { setBusy(false); }
  }

  return <main className="mx-auto max-w-lg space-y-5 px-5 py-12 text-black">
    <h1 className="text-center text-3xl font-bold">Sign in to your account</h1>
    <form className="grid gap-4 rounded-lg border bg-slate-50 p-6" onSubmit={submit}>
      <label>Email address <input className="input input-bordered block w-full" name="email" autoComplete="email" type="email" required /></label>
      <label>Password <input className="input input-bordered block w-full" name="password" autoComplete="current-password" type="password" required /></label>
      {error && <p role="alert" className="text-red-700">{error}</p>}
      <button className="btn btn-primary w-full" type="submit" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
      <Link href="/register" className="text-center text-blue-700 underline">Create an account</Link>
    </form>
  </main>;
}

export default function LoginPage() {
  return <Suspense fallback={<main className="p-8">Loading sign-in…</main>}><LoginForm /></Suspense>;
}

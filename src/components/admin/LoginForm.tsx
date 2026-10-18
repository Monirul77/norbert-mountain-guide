"use client";

import { useState, type FormEvent } from "react";
import { AlertCircle } from "lucide-react";

import { ApiError } from "@/lib/api";
import { signIn } from "@/lib/admin/adminApi";

interface LoginFormProps {
  onSignedIn: () => void;
}

const control =
  "w-full border border-t-border bg-t-card px-4 py-3 font-sans text-[13.5px] text-t-text outline-none transition-colors duration-200 focus:border-t-accent placeholder:text-t-muted/60";

/**
 * The sign-in screen.
 *
 * It shows whatever the backend said and adds nothing of its own, which for
 * this endpoint is always the same flat sentence whether the username was
 * wrong, the password was wrong or the body was malformed. Helping the
 * operator distinguish those cases would mean helping everyone else too.
 *
 * There is deliberately no `?next=` parameter. A login screen that redirects
 * to a URL from the query string is an open redirect unless every reader of
 * it remembers to allowlist the value; not reading one is one fewer thing to
 * get right, and the portal has six pages the operator can reach in a click.
 */
export default function LoginForm({ onSignedIn }: LoginFormProps) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);

    setSubmitting(true);
    setError(null);
    try {
      await signIn(String(form.get("username") ?? ""), String(form.get("password") ?? ""));
      onSignedIn();
    } catch (caught) {
      setError(
        caught instanceof ApiError ? caught.message : "Something went wrong. Try again.",
      );
      setSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-t-bg px-6 py-16">
      <div className="w-full max-w-[380px]">
        <p className="font-sans text-[10px] tracking-[0.24em] uppercase text-t-accent">
          Norbert Mountain Guide
        </p>
        <h1 className="mt-3 font-serif text-[28px] leading-tight text-t-text">Admin</h1>
        <p className="mt-2 font-sans text-[12.5px] leading-relaxed text-t-muted">
          Sign in to read submissions, waivers and the audit log.
        </p>

        <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-4" noValidate>
          <div className="flex flex-col gap-2">
            <label
              htmlFor="username"
              className="font-sans text-[11px] tracking-[0.14em] uppercase text-t-muted"
            >
              Username
            </label>
            <input
              id="username"
              name="username"
              type="text"
              autoComplete="username"
              required
              className={control}
            />
          </div>

          <div className="flex flex-col gap-2">
            <label
              htmlFor="password"
              className="font-sans text-[11px] tracking-[0.14em] uppercase text-t-muted"
            >
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              className={control}
            />
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-3 border border-red-400/50 bg-red-400/5 px-4 py-3 font-sans text-[12.5px] leading-relaxed text-red-400"
            >
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 inline-flex items-center justify-center gap-2 border border-t-accent px-6 py-3 font-sans text-[11px] tracking-widest uppercase text-t-accent transition-all duration-300 hover:bg-t-accent hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </div>
    </main>
  );
}

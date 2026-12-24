"use client";

import { useActionState, useState } from "react";
import { authenticate, type AuthState } from "@/app/actions";

const field =
  "w-full rounded-2xl border border-line bg-white px-4 py-3 text-base text-ink placeholder:text-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20";

export function AuthForm() {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [state, action, pending] = useActionState<AuthState, FormData>(authenticate, {});
  const signup = mode === "signup";

  return (
    <div className="space-y-4">
      <form action={action} className="space-y-3">
        <input type="hidden" name="mode" value={mode} />
        {signup && (
          <label className="block">
            <span className="sr-only">First name (optional)</span>
            <input name="display_name" autoComplete="given-name" placeholder="First name (optional)" className={field} />
          </label>
        )}
        <label className="block">
          <span className="sr-only">Email</span>
          <input
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="Email"
            defaultValue={state.email}
            className={field}
          />
        </label>
        <label className="block">
          <span className="sr-only">Password</span>
          <input
            name="password"
            type="password"
            autoComplete={signup ? "new-password" : "current-password"}
            required
            minLength={signup ? 8 : undefined}
            placeholder={signup ? "Password (8+ characters)" : "Password"}
            className={field}
          />
        </label>

        {state.error && (
          <p role="alert" className="text-sm text-danger">
            {state.error}
          </p>
        )}
        {state.message && (
          <p role="status" className="text-sm text-ink">
            {state.message}
          </p>
        )}

        <button
          type="submit"
          disabled={pending}
          className="w-full rounded-2xl bg-accent py-3 font-semibold text-white disabled:opacity-60"
        >
          {pending ? "One moment…" : signup ? "Create account" : "Sign in"}
        </button>
      </form>

      <button
        type="button"
        onClick={() => setMode(signup ? "signin" : "signup")}
        className="w-full py-2 text-sm text-muted"
      >
        {signup ? "Already have an account? " : "New here? "}
        <span className="font-semibold text-accent">{signup ? "Sign in" : "Create an account"}</span>
      </button>
    </div>
  );
}

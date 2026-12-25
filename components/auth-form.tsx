"use client";

import { useActionState, useState } from "react";
import { authenticate, type AuthMode, type AuthState } from "@/app/actions";

const field =
  "w-full rounded-2xl border-2 border-line bg-white px-4 py-3 text-base text-ink placeholder:text-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20";

const COPY = {
  signup: {
    tab: "I'm new",
    title: "Create your account",
    help: "You only do this once.",
    button: "Create my account",
  },
  signin: {
    tab: "I have an account",
    title: "Welcome back",
    help: "Type the email and password you chose before.",
    button: "Sign in",
  },
} as const;

export function AuthForm({ start = "signup" }: { start?: AuthMode }) {
  const [mode, setMode] = useState<AuthMode>(start);
  const [show, setShow] = useState(false);
  const [state, action, pending] = useActionState<AuthState, FormData>(authenticate, {});
  // An answer from the server can move to the other tab ("you already have an account").
  const [seen, setSeen] = useState(state);
  if (state !== seen) {
    setSeen(state);
    if (state.mode) setMode(state.mode);
  }
  const signup = mode === "signup";
  const copy = COPY[mode];

  return (
    <div className="space-y-4">
      <div role="group" aria-label="New here, or coming back?" className="grid grid-cols-2 gap-1.5 rounded-3xl bg-cheer p-1.5">
        {(["signup", "signin"] as const).map((choice) => (
          <button
            key={choice}
            type="button"
            aria-pressed={mode === choice}
            onClick={() => setMode(choice)}
            className={`min-h-12 rounded-2xl px-2 text-base font-bold ${mode === choice ? "bg-accent text-white shadow-sm" : "text-ink"}`}
          >
            {COPY[choice].tab}
          </button>
        ))}
      </div>

      <div>
        <h2 className="text-2xl font-bold tracking-tight">{copy.title}</h2>
        <p className="text-muted">{copy.help}</p>
      </div>

      <form action={action} className="space-y-3">
        <input type="hidden" name="mode" value={mode} />
        {signup && (
          <label className="block space-y-1">
            <span className="font-semibold">Your first name</span>
            <input name="display_name" autoComplete="given-name" defaultValue={state.name} className={field} />
          </label>
        )}
        <label className="block space-y-1">
          <span className="font-semibold">Your email</span>
          <input name="email" type="email" autoComplete="email" required defaultValue={state.email} className={field} />
        </label>
        <div className="space-y-1">
          <label htmlFor="password" className="block font-semibold">
            {signup ? "Choose a password (8 or more)" : "Your password"}
          </label>
          <input
            id="password"
            name="password"
            type={show ? "text" : "password"}
            autoComplete={signup ? "new-password" : "current-password"}
            autoCapitalize="none"
            required
            minLength={signup ? 8 : undefined}
            className={field}
          />
          <button type="button" onClick={() => setShow(!show)} className="min-h-10 text-base font-semibold text-accent">
            {show ? "Hide password" : "Show password"}
          </button>
        </div>

        {state.error && state.mode === mode && (
          <p role="alert" className="rounded-2xl border-2 border-danger/40 bg-white p-3 font-medium text-danger">
            {state.error}
          </p>
        )}

        <button
          type="submit"
          disabled={pending}
          className="w-full rounded-2xl bg-accent py-4 text-lg font-bold text-white shadow-md disabled:opacity-60"
        >
          {pending ? "One moment…" : copy.button}
        </button>
      </form>
    </div>
  );
}

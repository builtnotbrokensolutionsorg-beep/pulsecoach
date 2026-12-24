"use client";

import { useRef } from "react";
import { signOut } from "@/app/actions";
import { MorningNudge } from "@/components/morning-nudge";
import { DISCLAIMER } from "@/lib/disclaimer";

export function SettingsDrawer({ email, morningTime }: { email: string; morningTime: string | null }) {
  const ref = useRef<HTMLDialogElement>(null);
  const close = () => ref.current?.close();

  return (
    <>
      <button
        type="button"
        onClick={() => ref.current?.showModal()}
        aria-label="Open settings"
        className="grid h-11 w-11 place-items-center rounded-full text-ink"
      >
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
          <path d="M4 7h10M18 7h2M4 17h2M10 17h10" />
          <circle cx="16" cy="7" r="2" />
          <circle cx="8" cy="17" r="2" />
        </svg>
      </button>

      <dialog
        ref={ref}
        aria-labelledby="settings-title"
        onClick={(e) => e.target === e.currentTarget && close()}
        className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-[min(20rem,85vw)] border-l border-line bg-canvas p-0 text-ink backdrop:bg-ink/30"
      >
        <div className="flex h-full flex-col gap-4 overflow-y-auto p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <div className="flex items-center justify-between">
            <h2 id="settings-title" className="text-xl font-bold">
              Settings
            </h2>
            <button type="button" onClick={close} className="min-h-11 px-2 font-semibold text-accent">
              Done
            </button>
          </div>

          <div className="rounded-2xl border border-line bg-white p-4">
            <p className="text-xs text-muted">Signed in as</p>
            <p className="break-all text-sm font-medium">{email}</p>
          </div>

          <MorningNudge time={morningTime} />

          <p className="rounded-2xl border border-line bg-white p-4 text-sm text-muted">{DISCLAIMER}</p>

          <form action={signOut} className="mt-auto">
            <button type="submit" className="w-full rounded-2xl border border-line bg-white py-3 font-semibold text-danger">
              Sign out
            </button>
          </form>
        </div>
      </dialog>
    </>
  );
}

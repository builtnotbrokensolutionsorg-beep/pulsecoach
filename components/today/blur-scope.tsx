"use client";

import { useState, useTransition } from "react";
import { setBlurDetails } from "@/app/(tabs)/today/actions";

/** Wraps the Today screen. While on, anything marked "private" inside is blurred by CSS. */
export function BlurScope({ initial, heading, children }: { initial: boolean; heading: React.ReactNode; children: React.ReactNode }) {
  const [blur, setBlur] = useState(initial);
  const [failed, setFailed] = useState(false);
  const [, startSaving] = useTransition();

  function toggle() {
    const next = !blur;
    setBlur(next);
    setFailed(false);
    startSaving(async () => {
      const result = await setBlurDetails(next);
      if (result.error) setFailed(true);
    });
  }

  return (
    <div data-blur={blur} className="space-y-4">
      {heading}
      {children}
      <button type="button" role="switch" aria-checked={blur} onClick={toggle} className="mx-auto flex min-h-12 items-center gap-3 font-medium">
        Hide my details
        <span className={`flex h-6 w-10 items-center rounded-full p-0.5 ${blur ? "bg-accent" : "bg-line"}`}>
          <span className={`h-5 w-5 rounded-full bg-white shadow transition-transform ${blur ? "translate-x-4" : ""}`} />
        </span>
      </button>
      {failed && (
        <p role="alert" className="text-center text-sm text-danger">
          Couldn&apos;t remember that choice. It will reset when you reload.
        </p>
      )}
    </div>
  );
}

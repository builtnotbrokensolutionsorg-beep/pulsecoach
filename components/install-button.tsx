"use client";

import { useEffect, useState } from "react";
import { installKind, type InstallKind } from "@/lib/install";

type InstallPrompt = Event & { prompt: () => Promise<unknown>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };
declare global {
  interface Window {
    __installPrompt?: InstallPrompt | null;
    __installed?: boolean;
  }
}

const STEPS: Record<"iphone" | "android", string[]> = {
  iphone: [
    "Tap the Share button (a square with an arrow pointing up). If you don't see it, tap ••• first.",
    "Scroll down and tap “Add to Home Screen”.",
    "Tap “Add”. Then open PulseCoach from its new picture on your phone.",
  ],
  android: [
    "Tap the menu (⋮ or ☰) in the corner of your screen.",
    "Tap “Install app” or “Add to Home screen”.",
    "Tap “Install”. Then open PulseCoach from its new picture on your phone.",
  ],
};

/** One big button that puts the app on the phone. Shows nothing once it's there, or on a computer. */
export function InstallButton() {
  const [kind, setKind] = useState<InstallKind>("none");
  const [showSteps, setShowSteps] = useState(false);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    const look = () => {
      const standalone =
        window.matchMedia?.("(display-mode: standalone)").matches || Boolean((navigator as { standalone?: boolean }).standalone);
      setKind(installKind(navigator.userAgent, navigator.maxTouchPoints ?? 0, standalone));
      setInstalled(Boolean(window.__installed));
    };
    look();
    window.addEventListener("installchange", look);
    return () => window.removeEventListener("installchange", look);
  }, []);

  if (installed) {
    return (
      <p role="status" className="rounded-3xl bg-cheer p-4 text-center text-lg font-bold">
        🎉 It&apos;s on your phone! Look for the PulseCoach picture.
      </p>
    );
  }
  if (kind === "none") return null;

  async function install() {
    const offer = window.__installPrompt;
    // Android browsers usually offer their own install box. Otherwise, show the steps.
    if (!offer) return setShowSteps((open) => !open);
    window.__installPrompt = null; // each offer can only be used once
    await offer.prompt();
    if ((await offer.userChoice).outcome !== "accepted") setShowSteps(true);
  }

  return (
    <section className="space-y-3 rounded-3xl border-2 border-accent bg-white p-4">
      {kind === "in-app" ? (
        <p className="text-lg">
          To put PulseCoach on your phone, first open this page in <strong>Safari</strong> or <strong>Chrome</strong>: tap
          the menu in the corner and choose <strong>Open in browser</strong>.
        </p>
      ) : (
        <>
          <button type="button" onClick={install} aria-expanded={showSteps} className="min-h-16 w-full rounded-2xl bg-accent px-3 text-xl font-bold text-white">
            📲 Put PulseCoach on your phone
          </button>
          {showSteps && (
            <ol className="space-y-3">
              {STEPS[kind].map((step, i) => (
                <li key={step} className="flex gap-3 text-lg leading-snug">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-ink font-bold text-white">{i + 1}</span>
                  {step}
                </li>
              ))}
            </ol>
          )}
        </>
      )}
    </section>
  );
}

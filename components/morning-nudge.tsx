"use client";

import { useEffect, useState } from "react";
import { savePushSubscription } from "@/app/push-actions";

type State = "checking" | "unavailable" | "install" | "off" | "on" | "blocked";

function keyBytes(base64url: string) {
  const text = atob(base64url.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(text, (c) => c.charCodeAt(0));
}

async function currentState(): Promise<State> {
  const iphone = /iPhone|iPad|iPod/.test(navigator.userAgent);
  const installed = window.matchMedia?.("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone;
  // iPhones only allow notifications once the app is on the Home Screen.
  if (iphone && !installed) return "install";
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return "unavailable";
  if (Notification.permission === "denied") return "blocked";
  const registration = await navigator.serviceWorker.getRegistration();
  return (await registration?.pushManager.getSubscription()) ? "on" : "off";
}

/** The "good morning" notification switch. Set whenOffOnly to hide it once it's working. */
export function MorningNudge({ time, whenOffOnly = false }: { time: string | null; whenOffOnly?: boolean }) {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const [state, setState] = useState<State>("checking");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [justTurnedOn, setJustTurnedOn] = useState(false);

  useEffect(() => {
    currentState().then(setState, () => setState("unavailable"));
  }, []);

  if (!publicKey || state === "checking" || state === "unavailable") return null;
  // On the main screens, stay out of the way once it's on, and leave installing to the install button.
  if (whenOffOnly && ((state === "on" && !justTurnedOn) || state === "install")) return null;

  async function change(turnOn: boolean) {
    setBusy(true);
    setError("");
    try {
      const registration = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;
      if (turnOn) {
        if ((await Notification.requestPermission()) !== "granted") return setState(await currentState());
        const subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(publicKey!) });
        const result = await savePushSubscription(subscription.toJSON());
        if (result.error) {
          await subscription.unsubscribe();
          return setError(result.error);
        }
      } else {
        const result = await savePushSubscription(null);
        if (result.error) return setError(result.error);
        await (await registration.pushManager.getSubscription())?.unsubscribe();
      }
      setState(turnOn ? "on" : "off");
      setJustTurnedOn(turnOn);
    } catch {
      setError("Couldn't change that just now. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-2 rounded-3xl border border-line bg-white p-4">
      <h2 className="text-lg font-bold">☀️ Good-morning message</h2>
      {state === "install" && (
        <p>
          To get it on an iPhone: tap the <strong>Share</strong> button, then <strong>Add to Home Screen</strong>. Open
          PulseCoach from there.
        </p>
      )}
      {state === "blocked" && <p>Notifications are turned off for this app. Turn them on in your phone&apos;s settings.</p>}
      {state === "off" && (
        <>
          <p>Get a friendly hello on this phone{time ? ` around ${time}` : ""}.</p>
          <button type="button" onClick={() => change(true)} disabled={busy} className="min-h-14 w-full rounded-2xl bg-accent text-lg font-semibold text-white disabled:opacity-60">
            Turn it on
          </button>
        </>
      )}
      {state === "on" && (
        <>
          <p role="status">
            {justTurnedOn ? "🎉 All set! " : ""}It&apos;s on{time ? ` and arrives around ${time}` : ""}.
          </p>
          <button type="button" onClick={() => change(false)} disabled={busy} className="min-h-12 w-full rounded-2xl border border-line font-semibold">
            Turn it off
          </button>
        </>
      )}
      {error && (
        <p role="alert" className="text-danger">
          {error}
        </p>
      )}
    </section>
  );
}

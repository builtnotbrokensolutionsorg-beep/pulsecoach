"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Buddy } from "@/components/buddy";
import { LIMITS, type ChatMessage, type Intent } from "@/lib/coach/types";
import { DISCLAIMER } from "@/lib/disclaimer";
import { buddyHello } from "@/lib/words";

const CHIPS: { intent: Intent; label: string; placeholder: string }[] = [
  { intent: "meal_log", label: "I ate", placeholder: "What did you eat?" },
  { intent: "workout_log", label: "I moved", placeholder: "What did you do, and for how long?" },
  { intent: "sleep", label: "My sleep", placeholder: "How did you sleep?" },
  { intent: "menu_pick", label: "Help me order", placeholder: "Add a menu photo, or type some options" },
];

/** Shrinks a photo before it is sent. Falls back to the original if the browser can't. */
async function shrink(file: File): Promise<Blob> {
  try {
    const picture = await createImageBitmap(file);
    const scale = Math.min(1, 1568 / Math.max(picture.width, picture.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(picture.width * scale);
    canvas.height = Math.round(picture.height * scale);
    canvas.getContext("2d")!.drawImage(picture, 0, 0, canvas.width, canvas.height);
    const small = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.85));
    return small ?? file;
  } catch {
    return file;
  }
}

function Bubble({ message }: { message: ChatMessage }) {
  const mine = message.role === "user";
  return (
    <li className={`flex flex-col gap-1.5 ${mine ? "items-end" : "items-start"}`}>
      {message.imageUrl && (
        // Signed, short-lived link from private storage, so next/image can't cache it.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={message.imageUrl} alt="Photo you sent" className="max-h-60 max-w-[80%] rounded-3xl border border-line object-cover" />
      )}
      {message.content && (
        <p className={`max-w-[85%] rounded-3xl px-4 py-2.5 wrap-break-word whitespace-pre-wrap ${mine ? "rounded-br-md bg-accent text-white" : "rounded-bl-md bg-bubble shadow-sm"}`}>
          {message.content}
        </p>
      )}
      {(message.card || message.receipts.length > 0) && (
        <div className="w-[85%] space-y-1.5 rounded-2xl border border-line bg-white p-3">
          {message.receipts.some((r) => r.type === "toggle_mission" && r.label.startsWith("Done")) && (
            <p className="text-lg font-bold text-accent">🎉 Well done!</p>
          )}
          {message.card && (
            <div>
              <p className="font-semibold">{message.card.title}</p>
              {message.card.subtitle && <p className="text-muted">{message.card.subtitle}</p>}
            </div>
          )}
          {message.receipts.length > 0 && (
            <ul className={`space-y-1 ${message.card ? "border-t border-line pt-1.5" : ""}`}>
              {message.receipts.map((receipt, i) => (
                <li key={i} className="flex gap-2">
                  <span aria-hidden="true" className="text-accent">✓</span>
                  {receipt.label}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </li>
  );
}

export function Chat({
  history,
  name,
  hour,
  christmas,
}: {
  history: ChatMessage[];
  name: string | null;
  hour: number;
  christmas: boolean;
}) {
  const router = useRouter();
  const [recent, setRecent] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [mode, setMode] = useState<Intent>("text");
  const [pending, setPending] = useState<{ text: string; photo: boolean } | null>(null);
  const [error, setError] = useState("");
  // Set when the last reply ticked something off or saved a log: Biscuit celebrates.
  const [cheering, setCheering] = useState("");
  const picker = useRef<HTMLInputElement>(null);
  const end = useRef<HTMLDivElement>(null);

  // The server list catches up after a refresh, so drop anything it already has.
  const messages = [...history, ...recent.filter((m) => !history.some((h) => h.id === m.id))];
  const chip = CHIPS.find((c) => c.intent === mode);

  useEffect(() => {
    end.current?.scrollIntoView?.({ block: "end" });
  }, [messages.length, pending]);

  async function send(intent: Intent) {
    if (pending) return;
    const checkin = intent === "checkin";
    const words = checkin ? "" : text.trim();
    const file = checkin ? null : photo;
    if (!checkin && !words && !file) return;

    setError("");
    setPending({ text: words, photo: Boolean(file) });
    try {
      const form = new FormData();
      form.set("intent", intent);
      form.set("text", words);
      if (file) form.set("image", await shrink(file), "photo.jpg");

      const response = await fetch("/api/chat", { method: "POST", body: form });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.messages) {
        setError(result.error ?? "That didn't send. Please try again.");
        return;
      }
      setRecent((list) => [...list, ...result.messages]);
      const receipts = (result.messages as ChatMessage[]).flatMap((m) => m.receipts);
      const ticked = receipts.some((r) => r.type === "toggle_mission" && r.label.startsWith("Done"));
      const logged = receipts.some((r) => r.type === "log_health");
      const who = name ? `, ${name}` : "";
      setCheering(ticked ? `Hooray${who}! You ticked one off.` : logged ? `Well done for telling me${who}!` : "");
      if (!checkin) {
        setText("");
        setPhoto(null);
        setMode("text");
      }
      router.refresh();
    } catch {
      setError("You seem to be offline. Your message is still here.");
    } finally {
      setPending(null);
    }
  }

  return (
    <section className="flex flex-1 flex-col">
      <h1 className="sr-only">Chat</h1>
      <div className="sticky top-[calc(3.75rem+1px)] z-[5] -mx-4 -mt-5 mb-3 flex items-center gap-2 border-b border-line bg-white/85 px-4 py-1.5 backdrop-blur">
        <Buddy mood={cheering ? "cheer" : hour < 12 ? "morning" : "hello"} className="h-20 w-20" />
        <p role="status" className={`flex-1 rounded-2xl rounded-bl-md px-3 py-2 leading-snug font-semibold ${cheering ? "bg-cheer" : "bg-white shadow-sm"}`}>
          {cheering || buddyHello({ hour, name, christmas })}
        </p>
      </div>
      <ul aria-live="polite" className="flex-1 space-y-3 pb-4">
        {messages.map((m) => (
          <Bubble key={m.id} message={m} />
        ))}
        {pending && (pending.text || pending.photo) && (
          <li className="flex justify-end">
            <p className="max-w-[85%] rounded-3xl rounded-br-md bg-accent px-4 py-2.5 whitespace-pre-wrap text-white opacity-60">
              {pending.photo ? "📷 " : ""}
              {pending.text}
            </p>
          </li>
        )}
        {pending && (
          <li>
            <p role="status" className="w-fit animate-pulse rounded-3xl rounded-bl-md bg-bubble px-4 py-2.5 text-muted">
              Coach is typing…
            </p>
          </li>
        )}
      </ul>
      <div ref={end} />

      <div className="sticky bottom-[calc(4rem+1px+env(safe-area-inset-bottom))] -mx-4 -mb-5 space-y-2 border-t border-line bg-white/90 px-4 pt-2 pb-2 backdrop-blur">
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          {CHIPS.map((c) => (
            <button
              key={c.intent}
              type="button"
              aria-pressed={mode === c.intent}
              onClick={() => {
                const on = mode !== c.intent;
                setMode(on ? c.intent : "text");
                if (on && c.intent === "menu_pick" && !photo) picker.current?.click();
              }}
              className={`min-h-11 rounded-full border px-4 text-base font-medium ${mode === c.intent ? "border-accent bg-accent text-white" : "border-line bg-white"}`}
            >
              {c.label}
            </button>
          ))}
          <button type="button" onClick={() => send("checkin")} disabled={Boolean(pending)} className="min-h-11 rounded-full border-2 border-accent bg-white px-4 text-base font-semibold text-accent disabled:opacity-60">
            How am I doing?
          </button>
        </div>

        {photo && (
          <p className="flex items-center justify-between rounded-2xl border border-line bg-white px-3 py-1.5 text-sm">
            <span className="truncate">Photo ready: {photo.name}</span>
            <button type="button" onClick={() => setPhoto(null)} className="min-h-9 shrink-0 px-2 font-semibold text-accent">
              Remove
            </button>
          </p>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            send(mode);
          }}
          className="flex items-end gap-2"
        >
          <input
            ref={picker}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0] ?? null;
              setPhoto(file);
              e.target.value = "";
            }}
          />
          <button type="button" onClick={() => picker.current?.click()} aria-label="Add a photo" className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-line bg-white">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
              <circle cx="12" cy="13" r="3.5" />
            </svg>
          </button>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                send(mode);
              }
            }}
            rows={1}
            maxLength={LIMITS.text}
            aria-label="Message"
            placeholder={chip?.placeholder ?? "Message your coach"}
            className="max-h-32 min-h-11 flex-1 resize-none rounded-3xl border border-line bg-white px-4 py-2.5 text-base [field-sizing:content] focus:border-accent focus:outline-none"
          />
          <button type="submit" disabled={Boolean(pending) || (!text.trim() && !photo)} aria-label="Send" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-accent text-white disabled:opacity-40">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 19V5M6 11l6-6 6 6" />
            </svg>
          </button>
        </form>
        <p className="text-center text-xs text-muted">{DISCLAIMER}</p>
      </div>
    </section>
  );
}

import type Anthropic from "@anthropic-ai/sdk";
import type { ImageType, Intent, Receipt } from "@/lib/coach/types";

const ASK: Record<Intent, string> = {
  text: "",
  meal_log: "[Log meal] ",
  workout_log: "[Log workout] ",
  sleep: "[Sleep check] ",
  menu_pick: "[Menu pick: help them choose] ",
  checkin:
    "[They tapped Generate Check-In. Write a short check-in from today's missions and recent logs, with a card, and ask one easy question. Save no actions.]",
};

export type HistoryRow = { role: string; content: string; image_url: string | null; metadata_json: unknown };

/** Past messages (oldest first) plus the new one, in the form the API takes. */
export function buildTurns(
  history: HistoryRow[],
  latest: { intent: Intent; text: string; image?: { type: ImageType; base64: string } },
): Anthropic.Beta.BetaMessageParam[] {
  const turns: Anthropic.Beta.BetaMessageParam[] = history
    .filter((m) => m.role === "user" || m.role === "assistant")
    .map((m) => {
      const receipts = (m.metadata_json as { receipts?: Receipt[] } | null)?.receipts ?? [];
      const saved = receipts.length ? `\n(Saved: ${receipts.map((r) => r.label).join("; ")})` : "";
      const content = `${m.image_url ? "[photo] " : ""}${m.content}${saved}`;
      return { role: m.role as "user" | "assistant", content: content || "(empty)" };
    });
  // A conversation has to open with the person.
  if (turns[0]?.role === "assistant") turns.unshift({ role: "user", content: "(They opened the app.)" });

  const words = `${ASK[latest.intent]}${latest.text}`.trim() || "(They sent a photo.)";
  turns.push({
    role: "user",
    content: latest.image
      ? [
          { type: "image", source: { type: "base64", media_type: latest.image.type, data: latest.image.base64 } },
          { type: "text", text: words },
        ]
      : words,
  });
  return turns;
}

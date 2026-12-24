import { safeAction, type SafeAction } from "@/lib/coach/schema";
import type { Card } from "@/lib/coach/types";

export type CoachReply = { text: string; actions: SafeAction[]; card: Card | null };

const GARBLED = "Sorry, I garbled that one. Could you say it again?";
const DECLINED = "That's not something I can help with here. I'm glad to keep going on your goals.";

/**
 * Reads Claude's answer without ever throwing. Good JSON is used; plain text is shown as it is;
 * anything broken becomes a short apology. Actions that don't pass the limits are left out.
 */
export function readReply(raw: string, stopReason: string | null): CoachReply {
  const nothing = { actions: [], card: null };
  if (stopReason === "refusal") return { text: DECLINED, ...nothing };
  if (stopReason === "schema_enforcement_failed") return { text: GARBLED, ...nothing };

  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    const plain = raw.trim();
    const looksLikeJson = plain.startsWith("{") || plain.startsWith("[") || plain.startsWith("`");
    return { text: !plain || looksLikeJson ? GARBLED : plain.slice(0, 2000), ...nothing };
  }

  const { reply_text, actions, card } = (data ?? {}) as Record<string, unknown>;
  if (typeof reply_text !== "string" || !reply_text.trim()) return { text: GARBLED, ...nothing };

  const { title, subtitle } = (card ?? {}) as Record<string, unknown>;
  return {
    text: reply_text.trim().slice(0, 2000),
    actions: (Array.isArray(actions) ? actions : [])
      .flatMap((action) => {
        const checked = safeAction.safeParse(action);
        return checked.success ? [checked.data] : [];
      })
      .slice(0, 8),
    card:
      typeof title === "string" && title.trim()
        ? { title: title.trim().slice(0, 80), subtitle: typeof subtitle === "string" ? subtitle.trim().slice(0, 200) : "" }
        : null,
  };
}

import "server-only";
import type { Card, ChatMessage, Receipt } from "@/lib/coach/types";
import type { createClient } from "@/lib/supabase/server";

export const MESSAGE_COLUMNS = "id, role, content, image_url, metadata_json";

type Row = { id: string; role: string; content: string; image_url: string | null; metadata_json: unknown };

/** Database rows to chat bubbles, with short-lived links for any photos. */
export async function toChatMessages(supabase: Awaited<ReturnType<typeof createClient>>, rows: Row[]) {
  const paths = rows.flatMap((r) => (r.image_url ? [r.image_url] : []));
  const links = new Map<string, string>();
  if (paths.length) {
    const { data } = await supabase.storage.from("uploads").createSignedUrls(paths, 3600);
    for (const item of data ?? []) if (item.path && item.signedUrl) links.set(item.path, item.signedUrl);
  }

  return rows
    .filter((r) => r.role === "user" || r.role === "assistant")
    .map((r): ChatMessage => {
      const meta = (r.metadata_json ?? {}) as { card?: Card | null; receipts?: Receipt[] };
      return {
        id: r.id,
        role: r.role as ChatMessage["role"],
        content: r.content,
        imageUrl: r.image_url ? (links.get(r.image_url) ?? null) : null,
        card: meta.card ?? null,
        receipts: meta.receipts ?? [],
      };
    });
}

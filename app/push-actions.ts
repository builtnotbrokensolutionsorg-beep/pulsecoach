"use server";

import { requireUser } from "@/lib/auth";
import { parseSubscription } from "@/lib/push/subscription";
import { createClient } from "@/lib/supabase/server";

/** Remembers, or forgets (null), where to send this person's morning notification. */
export async function savePushSubscription(subscription: unknown): Promise<{ error?: string }> {
  const user = await requireUser();
  const value = subscription === null ? null : parseSubscription(subscription);
  if (subscription !== null && !value) return { error: "This phone's notifications aren't supported." };

  const supabase = await createClient();
  const { error } = await supabase.from("users").update({ push_subscription: value }).eq("id", user.id);
  return error ? { error: "That didn't save. Please try again." } : {};
}

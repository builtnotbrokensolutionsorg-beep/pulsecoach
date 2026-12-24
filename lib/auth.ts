import "server-only";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { supabaseEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export type SessionUser = { id: string; email: string; displayName: string | null };

/** The verified signed-in user, or null. Cached for the length of one request. */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  await connection(); // never prerender anything that depends on who is signed in
  if (!supabaseEnv()) return null;

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims) return null;

  const name = claims.user_metadata?.display_name;
  return {
    id: claims.sub,
    email: claims.email ?? "",
    displayName: typeof name === "string" && name ? name : null,
  };
});

export async function requireUser() {
  const user = await getSessionUser();
  if (!user) redirect("/");
  return user;
}

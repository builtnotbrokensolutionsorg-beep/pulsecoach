"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { supabaseEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export type AuthState = { error?: string; message?: string; email?: string };

export async function authenticate(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const mode = formData.get("mode") === "signup" ? "signup" : "signin";
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const displayName = String(formData.get("display_name") ?? "").trim().slice(0, 60);

  if (!supabaseEnv()) return { error: "Sign-in isn't set up yet.", email };
  if (!email.includes("@")) return { error: "Enter your email address.", email };
  if (!password) return { error: "Enter your password.", email };
  if (mode === "signup" && password.length < 8) {
    return { error: "Use at least 8 characters for your password.", email };
  }

  const supabase = await createClient();

  if (mode === "signup") {
    const origin = (await headers()).get("origin");
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: origin ? `${origin}/` : undefined,
        data: { display_name: displayName },
      },
    });
    if (error) return { error: error.message, email };
    if (!data.session) {
      return { message: "Check your email for a link to confirm your account.", email };
    }
  } else {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { error: error.message, email };
  }

  revalidatePath("/", "layout");
  redirect("/");
}

export async function signOut() {
  if (supabaseEnv()) {
    const supabase = await createClient();
    await supabase.auth.signOut({ scope: "local" });
  }
  revalidatePath("/", "layout");
  redirect("/");
}

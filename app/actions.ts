"use server";

import type { AuthError } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { supabaseEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export type AuthMode = "signin" | "signup";
/** `mode` is the tab the message belongs to, so the screen can switch to it. */
export type AuthState = { error?: string; email?: string; name?: string; mode?: AuthMode };

const TOO_MANY = "Too many tries. Wait a few minutes, then try again.";

function signUpProblem(error: AuthError | null) {
  if (error?.code === "weak_password") return "That password is too easy to guess. Try a different one.";
  if (error?.code === "email_address_invalid") return "That email address doesn't look right. Check the spelling.";
  if (error?.status === 429) return TOO_MANY;
  if (error?.code === "email_address_not_authorized") {
    return "New accounts can't be made just yet. Ask the person who set up PulseCoach.";
  }
  // The database turns new accounts away once the family places are full.
  if (error?.code === "signup_disabled" || /database error/i.test(error?.message ?? "")) {
    return "New accounts are closed. If you already have one, tap \u201cI have an account\u201d.";
  }
  return "We couldn't make your account. Check your internet and try again.";
}

function signInProblem(error: AuthError) {
  if (error.code === "invalid_credentials") {
    return "That email and password don't match. Check the spelling. New here? Tap \u201cI'm new\u201d.";
  }
  if (error.code === "email_not_confirmed") {
    return "This account isn't switched on yet. Ask the person who set up PulseCoach.";
  }
  if (error.status === 429) return TOO_MANY;
  return "We couldn't sign you in. Check your internet and try again.";
}

export async function authenticate(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const mode: AuthMode = formData.get("mode") === "signup" ? "signup" : "signin";
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const name = String(formData.get("display_name") ?? "").trim().slice(0, 60);
  const fail = (error: string, show: AuthMode = mode): AuthState => ({ error, email, name, mode: show });

  if (!supabaseEnv()) return fail("Sign-in isn't set up yet.");
  if (!email.includes("@")) return fail("Type your whole email address, like name@gmail.com.");
  if (!password) return fail("Type your password.");
  if (mode === "signup" && password.length < 8) {
    return fail("Your password needs at least 8 letters or numbers.");
  }

  const supabase = await createClient();

  if (mode === "signup") {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { display_name: name } },
    });
    if (error || !data.session) {
      // Often they made this account already. If the password is right, just let them in.
      const retry = await supabase.auth.signInWithPassword({ email, password });
      if (retry.error) {
        if (retry.error.code === "email_not_confirmed") return fail(signInProblem(retry.error), "signin");
        const exists = error
          ? error.code === "user_already_exists" || error.code === "email_exists"
          : data.user?.identities?.length === 0;
        if (exists) {
          return fail("You already have an account with this email. Type that password and tap Sign in.", "signin");
        }
        return fail(signUpProblem(error));
      }
    }
  } else {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return fail(signInProblem(error));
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

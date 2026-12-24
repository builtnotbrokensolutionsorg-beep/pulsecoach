import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type Profile = {
  display_name: string | null;
  timezone: string;
  primary_goal_track: string | null;
  future_you_why: string | null;
  allergies_prefs: string | null;
  blur_details_default: boolean;
  check_in_morning_time: string | null;
  check_in_evening_time: string | null;
};

export const getProfile = cache(async (): Promise<Profile> => {
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("users")
    .select(
      "display_name, timezone, primary_goal_track, future_you_why, allergies_prefs, blur_details_default, check_in_morning_time, check_in_evening_time",
    )
    .eq("id", user.id)
    .single();
  if (error) throw new Error(`Could not load your profile: ${error.message}`);
  return data as Profile;
});

/** For the tab screens: anyone who hasn't finished onboarding goes there first. */
export async function requireOnboarded() {
  const profile = await getProfile();
  if (!profile.primary_goal_track) redirect("/onboarding");
  return profile;
}

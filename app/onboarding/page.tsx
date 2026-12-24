import { redirect } from "next/navigation";
import { signOut } from "@/app/actions";
import { Logo } from "@/components/logo";
import { OnboardingWizard } from "@/components/onboarding-wizard";
import { requireUser } from "@/lib/auth";
import { DISCLAIMER } from "@/lib/disclaimer";
import { getProfile } from "@/lib/profile";

export const metadata = { title: "Get started" };

export default async function OnboardingPage() {
  await requireUser();
  const profile = await getProfile();
  if (profile.primary_goal_track) redirect("/");

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col gap-5 px-4 py-6">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-2 font-bold">
          <Logo className="h-7 w-7" />
          PulseCoach
        </span>
        <form action={signOut}>
          <button type="submit" className="min-h-11 px-2 text-sm text-muted">
            Sign out
          </button>
        </form>
      </div>
      <OnboardingWizard />
      <p className="mt-auto text-center text-xs text-muted">{DISCLAIMER}</p>
    </main>
  );
}

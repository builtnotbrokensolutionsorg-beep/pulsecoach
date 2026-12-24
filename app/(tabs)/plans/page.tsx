import { ComingSoon } from "@/components/coming-soon";
import { requireOnboarded } from "@/lib/profile";

export const metadata = { title: "Plans" };

export default async function PlansPage() {
  await requireOnboarded();
  return <ComingSoon title="Plans">Your plans, visit notes and reminders will live here.</ComingSoon>;
}

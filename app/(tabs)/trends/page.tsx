import { ComingSoon } from "@/components/coming-soon";
import { requireOnboarded } from "@/lib/profile";

export const metadata = { title: "Trends" };

export default async function TrendsPage() {
  await requireOnboarded();
  return <ComingSoon title="Trends">Your weight and follow-through charts will live here.</ComingSoon>;
}

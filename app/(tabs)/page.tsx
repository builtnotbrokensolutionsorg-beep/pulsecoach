import { AuthScreen } from "@/components/auth-screen";
import { Chat } from "@/components/chat/chat";
import { getSessionUser } from "@/lib/auth";
import { MESSAGE_COLUMNS, toChatMessages } from "@/lib/coach/messages";
import { localDate, localHour } from "@/lib/dates";
import { supabaseEnv } from "@/lib/env";
import { ensureMorningMessage } from "@/lib/morning";
import { requireOnboarded } from "@/lib/profile";
import { createClient } from "@/lib/supabase/server";
import { isChristmas } from "@/lib/words";

export default async function ChatPage({ searchParams }: PageProps<"/">) {
  const user = await getSessionUser();
  if (!user) {
    const { notice } = await searchParams;
    return <AuthScreen configured={Boolean(supabaseEnv())} notice={typeof notice === "string" ? notice : undefined} />;
  }

  const profile = await requireOnboarded();
  const supabase = await createClient();
  await ensureMorningMessage(supabase, profile, user.displayName);
  const { data, error } = await supabase
    .from("messages")
    .select(MESSAGE_COLUMNS)
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw new Error(`Could not load your messages: ${error.message}`);

  return (
    <Chat
      history={await toChatMessages(supabase, data.reverse())}
      name={user.displayName}
      hour={localHour(profile.timezone)}
      christmas={isChristmas(localDate(profile.timezone))}
    />
  );
}

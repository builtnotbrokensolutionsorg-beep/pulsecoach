import { BottomNav } from "@/components/bottom-nav";
import { InstallButton } from "@/components/install-button";
import { Logo } from "@/components/logo";
import { SettingsDrawer } from "@/components/settings-drawer";
import { getSessionUser } from "@/lib/auth";
import { formatTime } from "@/lib/dates";
import { getProfile } from "@/lib/profile";

export default async function TabsLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  // Signed out, "/" shows the sign-in screen with no header or tabs.
  if (!user) return <>{children}</>;

  const { check_in_morning_time: morning } = await getProfile();

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col">
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-canvas/95 py-2 pr-2 pl-4 pt-[max(0.5rem,env(safe-area-inset-top))] backdrop-blur">
        <span className="flex items-center gap-2 font-bold">
          <Logo className="h-7 w-7" />
          PulseCoach
        </span>
        <SettingsDrawer email={user.email} morningTime={morning ? formatTime(morning) : null} />
      </header>
      <main className="flex flex-1 flex-col gap-4 px-4 py-5">
        <InstallButton />
        {children}
      </main>
      <BottomNav />
    </div>
  );
}

import { AuthForm } from "@/components/auth-form";
import { InstallButton } from "@/components/install-button";
import { Logo } from "@/components/logo";
import { DISCLAIMER } from "@/lib/disclaimer";

export function AuthScreen({ configured, notice }: { configured: boolean; notice?: string }) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col justify-center gap-6 px-5 py-10">
      <div className="space-y-3">
        <Logo className="h-14 w-14 drop-shadow-md" />
        <h1 className="text-4xl font-bold tracking-tight">PulseCoach</h1>
        <p className="text-lg text-ink">A friendly nudge to keep the promises you make to yourself.</p>
      </div>

      <InstallButton />

      {notice === "confirmed" && (
        <p role="status" className="rounded-2xl border border-line bg-white p-4 text-sm">
          Almost there. If you opened the email link, sign in below to continue.
        </p>
      )}

      <div className="rounded-3xl border border-white bg-white/90 p-4 shadow-xl shadow-[#c9775a]/20">
        {configured ? (
          <AuthForm start={notice === "confirmed" ? "signin" : "signup"} />
        ) : (
          <p className="text-sm">
            Setup needed: add your Supabase URL and publishable key to <code>.env.local</code>, then restart the app.
          </p>
        )}
      </div>

      <p className="rounded-2xl bg-white/70 px-3 py-2 text-center text-xs text-muted">{DISCLAIMER}</p>
    </main>
  );
}

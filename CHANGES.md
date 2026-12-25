# Changes

## Biscuit, the little companion (latest)
- New: components/buddy.tsx (an original creature; only happy faces)
- Changed: components/chat/chat.tsx, components/today/mission-list.tsx, components/auth-screen.tsx, app/(tabs)/page.tsx,
  app/(tabs)/today/page.tsx, lib/words.ts, app/globals.css

## Coach reaches Claude on Netlify (latest)
- Changed: lib/coach/llm.ts (always calls api.anthropic.com with LLM_API_KEY; Netlify's AI Gateway settings are ignored)

## One-step sign-up and warmer backgrounds (latest)
- New: components/backdrop.tsx (sunrise art), supabase/migrations/0004_one_step_signup.sql (accounts work at once, 3 at most), supabase/tests/signup.sql
- Changed: app/actions.ts, components/auth-form.tsx, components/auth-screen.tsx, app/layout.tsx, app/manifest.ts, app/globals.css,
  app/(tabs)/layout.tsx, components/chat/chat.tsx, supabase/setup.sql, supabase/tests/{shim.sql,run.sh}, README.md

## Install button and hosting (latest)
- New: lib/install.ts, components/install-button.tsx, netlify.toml, supabase/setup.sql (the three migrations in one)
- Changed: app/layout.tsx, app/(tabs)/layout.tsx, components/auth-screen.tsx, components/morning-nudge.tsx,
  netlify/functions/morning-nudge.mjs, README.md

# Easier to use, praise, and a morning start

## New files
- supabase/migrations/0003_morning_start.sql (run after 0001 and 0002)
- supabase/tests/morning.sql
- lib/words.ts, lib/morning.ts
- lib/push/subscription.ts, lib/push/due.ts
- app/api/morning/route.ts, app/push-actions.ts
- components/morning-nudge.tsx
- public/sw.js
- netlify/functions/morning-nudge.mjs
- scripts/push-keys.mjs, types/web-push.d.ts
- CHANGES.md

## Changed files
- app/(tabs)/page.tsx, app/(tabs)/layout.tsx, app/(tabs)/today/page.tsx
- app/globals.css, app/manifest.ts, app/onboarding/actions.ts
- components/bottom-nav.tsx, components/settings-drawer.tsx, components/chat/chat.tsx
- components/today/blur-scope.tsx, components/today/mission-list.tsx, components/today/quick-sync.tsx
- lib/coach/prompt.ts, lib/dates.ts, proxy.ts
- supabase/tests/run.sh, supabase/tests/shim.sql
- .env.example, package.json, package-lock.json, README.md

## Keys for .env.local
Already needed: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, LLM_API_KEY
Only for the phone notification: NEXT_PUBLIC_VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, CRON_SECRET,
SUPABASE_SECRET_KEY, and VAPID_SUBJECT when not on Netlify (see README).

# PulseCoach

A mobile-first, text-based health accountability coach. Accountability tool only — not medical advice.

Next.js 16 (App Router, TypeScript), Tailwind CSS 4, Supabase (Postgres, email/password auth, Row Level Security, Storage).

## Set up

1. Create a Supabase project.
2. Apply the database: in the Supabase dashboard open **SQL Editor** and run each file once, in this order
   (with the Supabase CLI instead: `supabase link`, then `supabase db push`):
   (`supabase/setup.sql` is all four in one, for pasting once into a new project.)
   - `supabase/migrations/0001_init.sql`: 7 tables with Row Level Security, the profile trigger, and the private `uploads` bucket with owner-only policies.
   - `supabase/migrations/0002_onboarding_and_progress.sql`: functions for onboarding, the daily mission roll-over, streak and points. No new tables.
   - `supabase/migrations/0003_morning_start.sql`: the once-a-day morning message and two columns on `users` for the notification.
   - `supabase/migrations/0004_one_step_signup.sql`: new accounts work straight away with no email link, and only 3 can ever be made. Change the number in that file to allow more.
3. In **Authentication**: keep the Email provider on. Under **URL Configuration** set the Site URL and add
   `http://localhost:3000/` (and later your live address) to the Redirect URLs, for good measure. No confirmation email is needed (see 0004).
4. Copy `.env.example` to `.env.local` and fill it in.

| Key | Needed now | What it is |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | yes | Project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | yes | Publishable (or legacy anon) key. Safe in the browser because of RLS |
| `LLM_API_KEY` | for chat | Claude API key from https://platform.claude.com. Server only. Never prefix it with `NEXT_PUBLIC_` |
| `LLM_MODEL` | no | Defaults to `claude-opus-5-6`. Cheaper: `claude-sonnet-5-6`, `claude-haiku-5-5` |

The `NEXT_PUBLIC_` values are read at build time, so rebuild after changing them.

5. `npm install`, then `npm run dev` and open http://localhost:3000 (Node 20.9 or newer).

## Checks

- `npm run typecheck` and `npm run build`
- `supabase/tests/run.sh` tests both migrations (security rules, onboarding, roll-over, streak and points) on a throwaway local PostgreSQL database
  (it uses a small stand-in for Supabase's `auth` and `storage` schemas).

## Screens

`/` is the chat, and shows sign-in when you're signed out. `/today`, `/plans`, `/trends` are the other tabs.
`/onboarding` is the 4-step setup every new person sees first. `proxy.ts` refreshes the session and guards the signed-in screens.

## The chat coach

- `POST /api/chat` (multipart: `intent`, `text`, optional `image`) loads the profile, active plans, today's missions,
  the last 7 days of logs and the last 12 messages, then asks Claude for JSON: a short reply, actions and an optional card.
- Actions that pass `lib/coach/schema.ts` are saved as the signed-in person. Anything else is dropped.
- Photos are shrunk in the browser, checked on the server (JPEG, PNG or WebP, up to 5 MB) and kept in the private bucket.
- If a safety filter declines a request, Opus and Sonnet models retry it on another Claude model (server-side fallback).
- Anthropic keeps API data for 30 days for the default model. Messages, health details and photos sent to the coach go there.

## Before you put it online

- Every chat message is billed to your API key, and anyone who can sign up can send them. After your own accounts exist,
  turn off "Allow new users to sign up" in Supabase's Authentication settings, and set a spend limit in the Claude Console.

## Made for someone older

Two tabs only (Chat and Today), large text and buttons, everyday words, and a cheer when something gets done.
`/plans` and `/trends` still exist but aren't linked until they have something in them.

## Putting it on a phone

Once the app is online over https, send her the address. A big **Put PulseCoach on your phone** button is on the
sign-in screen and at the top of the app until it's installed. On Android it opens the browser's install box; on an
iPhone it shows the three steps. There's nothing to get from an app store.

On an iPhone, install first and sign in from the new icon: the installed app may not share Safari's sign-in.

## Starting the day

- **Morning message:** the first time the app is opened on a new day (from 4am), a hello with today's list is waiting in the chat.
  It's built from the data, so it needs no AI key and costs nothing.
- **Phone notification (optional):** at the morning check-in time. It needs the app online over https, plus:
  1. `npm run push-keys`, and put the three lines it prints in your host's environment settings.
  2. Add `SUPABASE_SECRET_KEY` (server only) and, off Netlify, `VAPID_SUBJECT` (like `mailto:you@example.com`).
  3. Something that calls `POST /api/morning` with `Authorization: Bearer <CRON_SECRET>` every 15 minutes.
     On Netlify, `netlify/functions/morning-nudge.mjs` does this on the published site.
  4. On the phone: open the app and tap **Turn it on**. On an iPhone, first use Share, then Add to Home Screen, and open it from there.

## How Today works

- Each day repeats the missions of every active plan. Missions you add by hand are for that day only.
- 10 points per log and per completed mission, recalculated from the data so re-ticking earns nothing extra.
- A streak is the run of days, ending today or yesterday, with at least one log or completed mission.
- Saving Quick daily sync again on the same day corrects that day's entry.
- Blood pressure keeps the top number in `value_numeric` and both numbers in `summary_text`.
- Reminders are only listed. The one notification is the morning hello.

## Phases

1. Scaffold, database, sign-in, app shell (done)
2. Onboarding and Today (done)
3. Chat and `POST /api/chat` (done)
4. Plans, reminders, `POST /api/plans/parse`
5. Trends and `POST /api/recaps/generate`
6. Mobile and PWA check

## To revisit

- A signed-in person can edit their own `points_total` and `streak_count` through Supabase's API,
  because the server routes will act as that person. Fine for a personal MVP; lock it down before any rewards matter.

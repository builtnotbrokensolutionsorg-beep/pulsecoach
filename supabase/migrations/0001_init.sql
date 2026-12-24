-- PulseCoach: initial schema. Seven tables, all behind Row Level Security, plus one private storage bucket.
-- Run once in the Supabase SQL editor (or with `supabase db push`).

begin;

-- 1. users: one profile row per auth user -------------------------------------------------
create table public.users (
  id                  uuid primary key references auth.users (id) on delete cascade,
  email               text,
  display_name        text,
  timezone            text not null default 'UTC',
  primary_goal_track  text,
  future_you_why      text,
  allergies_prefs     text,
  check_in_morning_time time,
  check_in_evening_time time,
  blur_details_default  boolean not null default false,
  streak_count        integer not null default 0 check (streak_count >= 0),
  points_total        integer not null default 0 check (points_total >= 0),
  created_at          timestamptz not null default now()
);

-- 2. messages ------------------------------------------------------------------------------
create table public.messages (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references public.users (id) on delete cascade,
  role          text not null check (role in ('user', 'assistant', 'system')),
  content       text not null default '',
  message_type  text not null default 'text'
                check (message_type in ('text', 'checkin', 'meal_log', 'workout_log', 'menu_pick', 'visit_summary', 'recap')),
  image_url     text,  -- path inside the private uploads bucket
  metadata_json jsonb not null default '{}'::jsonb,
  created_at    timestamptz not null default now()
);
create index messages_user_created_idx on public.messages (user_id, created_at);

-- 5. plans (created before daily_missions, which points at it) -----------------------------
create table public.plans (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid() references public.users (id) on delete cascade,
  title           text not null,
  provider_name   text,
  source_type     text not null default 'custom'
                  check (source_type in ('onboarding', 'doctor_visit', 'paste', 'glp1', 'custom')),
  raw_source_text text,
  ai_summary      text,
  start_date      date,
  duration_days   integer check (duration_days > 0),
  is_active       boolean not null default true,
  created_at      timestamptz not null default now(),
  unique (id, user_id)
);
create index plans_user_idx on public.plans (user_id, is_active);

-- 3. daily_missions ------------------------------------------------------------------------
create table public.daily_missions (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references public.users (id) on delete cascade,
  plan_id      uuid,
  title        text not null,
  category     text not null check (category in ('meal', 'movement', 'sleep', 'med', 'rehab', 'habit')),
  target_date  date not null,
  completed    boolean not null default false,
  source_label text,
  created_at   timestamptz not null default now(),
  -- A mission can only point at a plan that belongs to the same person.
  foreign key (plan_id, user_id) references public.plans (id, user_id) on delete set null (plan_id)
);
create index daily_missions_user_date_idx on public.daily_missions (user_id, target_date);
create index daily_missions_plan_idx on public.daily_missions (plan_id);

-- 4. health_logs ---------------------------------------------------------------------------
create table public.health_logs (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references public.users (id) on delete cascade,
  log_type      text not null
                check (log_type in ('meal', 'workout', 'weight', 'sleep', 'symptom', 'bp', 'medication', 'steps')),
  logged_at     timestamptz not null default now(),
  value_numeric numeric,
  unit          text,
  summary_text  text,
  calories      numeric,
  protein_g     numeric,
  carbs_g       numeric,
  fat_g         numeric,
  severity_1_10 smallint check (severity_1_10 between 1 and 10),
  notes         text
);
create index health_logs_user_logged_idx on public.health_logs (user_id, logged_at desc);
create index health_logs_user_type_idx on public.health_logs (user_id, log_type, logged_at desc);

-- 6. weekly_recaps -------------------------------------------------------------------------
create table public.weekly_recaps (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid() references public.users (id) on delete cascade,
  week_start_date date not null,
  win_summary     text,
  blocker_summary text,
  next_week_focus text,
  weight_delta    numeric,
  adherence_pct   numeric check (adherence_pct between 0 and 100),
  created_at      timestamptz not null default now()
);
create index weekly_recaps_user_week_idx on public.weekly_recaps (user_id, week_start_date desc);

-- 7. reminders -----------------------------------------------------------------------------
create table public.reminders (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null default auth.uid() references public.users (id) on delete cascade,
  label             text not null,
  schedule_type     text not null check (schedule_type in ('once', 'daily', 'weekly')),
  days_of_week_json jsonb not null default '[]'::jsonb check (jsonb_typeof(days_of_week_json) = 'array'),
  time_local        time not null,
  is_active         boolean not null default true
);
create index reminders_user_idx on public.reminders (user_id, is_active);

-- Row Level Security: a signed-in person sees and changes only their own rows ---------------
alter table public.users          enable row level security;
alter table public.messages       enable row level security;
alter table public.daily_missions enable row level security;
alter table public.health_logs    enable row level security;
alter table public.plans          enable row level security;
alter table public.weekly_recaps  enable row level security;
alter table public.reminders      enable row level security;

create policy "users: read own" on public.users
  for select to authenticated using ((select auth.uid()) = id);
create policy "users: update own" on public.users
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create policy "messages: own rows" on public.messages
  for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "daily_missions: own rows" on public.daily_missions
  for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "health_logs: own rows" on public.health_logs
  for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "plans: own rows" on public.plans
  for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "weekly_recaps: own rows" on public.weekly_recaps
  for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "reminders: own rows" on public.reminders
  for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Privileges. Signed-out visitors get nothing. Profile rows are created by the trigger below,
-- and a person cannot change their profile's id, email or created_at.
revoke all on public.users, public.messages, public.daily_missions, public.health_logs,
  public.plans, public.weekly_recaps, public.reminders from anon, authenticated;
grant select on public.users to authenticated;
grant update (display_name, timezone, primary_goal_track, future_you_why, allergies_prefs,
  check_in_morning_time, check_in_evening_time, blur_details_default, streak_count, points_total)
  on public.users to authenticated;
grant select, insert, update, delete on public.messages, public.daily_missions, public.health_logs,
  public.plans, public.weekly_recaps, public.reminders to authenticated;

-- Create the profile row when someone signs up ----------------------------------------------
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.users (id, email, display_name)
  values (new.id, new.email, nullif(left(new.raw_user_meta_data ->> 'display_name', 60), ''))
  on conflict (id) do nothing;
  return new;
end;
$$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Profiles for anyone who signed up before this ran
insert into public.users (id, email)
select id, email from auth.users
on conflict (id) do nothing;

-- Private bucket for meal, menu and note photos. Files live under "<user id>/...". ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('uploads', 'uploads', false, 10485760, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy "uploads: read own" on storage.objects
  for select to authenticated
  using (bucket_id = 'uploads' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "uploads: add own" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'uploads' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "uploads: change own" on storage.objects
  for update to authenticated
  using (bucket_id = 'uploads' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'uploads' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "uploads: delete own" on storage.objects
  for delete to authenticated
  using (bucket_id = 'uploads' and (storage.foldername(name))[1] = (select auth.uid())::text);

commit;

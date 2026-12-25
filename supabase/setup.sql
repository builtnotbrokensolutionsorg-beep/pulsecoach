-- PulseCoach: the whole database in one go. Paste into the Supabase SQL Editor of a NEW project and press Run.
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
-- PulseCoach phase 2: onboarding seed, daily mission roll-over, streak and points.
-- No new tables. Run once, after 0001_init.sql.
-- Every function runs as the signed-in person (security invoker), so Row Level Security applies.

begin;

-- The person's time zone if PostgreSQL knows it, otherwise UTC
create function public.local_zone(p_zone text)
returns text
language plpgsql
stable
set search_path = ''
as $$
begin
  perform now() at time zone p_zone;
  return p_zone;
exception when others then
  return 'UTC';
end;
$$;

-- Saves the onboarding answers and seeds the starter plan, missions and welcome message,
-- all or nothing. Returns false (and changes nothing) if this person already finished.
create function public.complete_onboarding(
  p_timezone text,
  p_goal_track text,
  p_future_you_why text,
  p_allergies_prefs text,
  p_morning time,
  p_evening time,
  p_plan_title text,
  p_plan_summary text,
  p_missions jsonb,
  p_welcome text,
  p_weight numeric,
  p_weight_unit text
)
returns boolean
language plpgsql
set search_path = ''
as $$
declare
  v_uid   uuid := auth.uid();
  v_track text;
  v_today date := (now() at time zone public.local_zone(p_timezone))::date;
  v_plan  uuid;
begin
  -- The row lock makes a double tap wait, then find onboarding already done.
  select u.primary_goal_track into v_track from public.users u where u.id = v_uid for update;
  if not found then
    raise exception 'profile not found';
  end if;
  if v_track is not null then
    return false;
  end if;

  update public.users set
    timezone = p_timezone,
    primary_goal_track = p_goal_track,
    future_you_why = p_future_you_why,
    allergies_prefs = p_allergies_prefs,
    check_in_morning_time = p_morning,
    check_in_evening_time = p_evening
  where id = v_uid;

  insert into public.plans (user_id, title, source_type, ai_summary, start_date)
  values (v_uid, p_plan_title, 'onboarding', p_plan_summary, v_today)
  returning id into v_plan;

  insert into public.daily_missions (user_id, plan_id, title, category, target_date, source_label)
  select v_uid, v_plan, m.title, m.category, v_today, p_plan_title
  from jsonb_to_recordset(p_missions) as m (title text, category text);

  insert into public.messages (user_id, role, content, message_type)
  values (v_uid, 'assistant', p_welcome, 'text');

  if p_weight is not null then
    insert into public.health_logs (user_id, log_type, value_numeric, unit, summary_text, notes)
    values (v_uid, 'weight', p_weight, p_weight_unit, p_weight || ' ' || p_weight_unit, 'Daily sync');
  end if;

  return true;
end;
$$;

-- On a new day, repeats each active plan's most recent missions. Safe to call any number of times.
-- Missions a person adds by hand have no plan, so they stay on the day they were added.
create function public.carry_forward_missions()
returns integer
language plpgsql
set search_path = ''
as $$
declare
  v_uid   uuid := auth.uid();
  v_zone  text;
  v_today date;
  v_count integer;
begin
  select public.local_zone(u.timezone) into v_zone from public.users u where u.id = v_uid for update;
  if not found then
    return 0;
  end if;
  v_today := (now() at time zone v_zone)::date;

  insert into public.daily_missions (user_id, plan_id, title, category, target_date, source_label)
  select v_uid, m.plan_id, m.title, m.category, v_today, m.source_label
  from public.daily_missions m
  join public.plans p on p.id = m.plan_id
  where m.user_id = v_uid
    and p.is_active
    and (p.duration_days is null or v_today < coalesce(p.start_date, p.created_at::date) + p.duration_days)
    and m.target_date = (select max(x.target_date) from public.daily_missions x
                         where x.plan_id = m.plan_id and x.target_date < v_today)
    and not exists (select 1 from public.daily_missions t
                    where t.plan_id = m.plan_id and t.target_date = v_today);

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

-- Recomputes streak and points from what is actually logged, so ticking a box off and on
-- cannot earn twice. 10 points per log and per completed mission. A streak is the run of days,
-- ending today or yesterday, with at least one log or completed mission.
create function public.refresh_progress()
returns table (streak integer, points integer)
language plpgsql
set search_path = ''
as $$
declare
  v_uid    uuid := auth.uid();
  v_zone   text;
  v_today  date;
  v_streak integer;
  v_points integer;
begin
  select public.local_zone(u.timezone) into v_zone from public.users u where u.id = v_uid for update;
  if not found then
    return;
  end if;
  v_today := (now() at time zone v_zone)::date;

  with days as (
    select (h.logged_at at time zone v_zone)::date as d from public.health_logs h where h.user_id = v_uid
    union
    select m.target_date from public.daily_missions m where m.user_id = v_uid and m.completed
  ), runs as (
    select d, d + (row_number() over (order by d desc))::integer as run from days where d <= v_today
  )
  select count(*) into v_streak from runs
  where run = (select r.run from runs r where r.d >= v_today - 1 order by r.d desc limit 1);

  v_points := 10 * (
    (select count(*) from public.health_logs h where h.user_id = v_uid)
    + (select count(*) from public.daily_missions m where m.user_id = v_uid and m.completed)
  );

  update public.users set streak_count = v_streak, points_total = v_points where id = v_uid;
  return query select v_streak, v_points;
end;
$$;

revoke execute on function
  public.local_zone(text),
  public.complete_onboarding(text, text, text, text, time, time, text, text, jsonb, text, numeric, text),
  public.carry_forward_missions(),
  public.refresh_progress()
from public, anon;
grant execute on function
  public.local_zone(text),
  public.complete_onboarding(text, text, text, text, time, time, text, text, jsonb, text, numeric, text),
  public.carry_forward_missions(),
  public.refresh_progress()
to authenticated;

commit;
-- PulseCoach: a good-morning message each day, and an optional phone notification.
-- No new tables. Run once, after 0002.

begin;

alter table public.users
  add column push_subscription jsonb,   -- where to send this person's morning notification
  add column morning_nudge_on date;     -- the last day one was sent

grant update (push_subscription) on public.users to authenticated;

-- The morning sender runs on the server with the secret key.
grant select, update on public.users to service_role;

-- Adds today's good-morning message once. Returns false if today already has one,
-- or if this is the first day (the welcome message covers it).
create function public.add_morning_message(p_content text)
returns boolean
language plpgsql
set search_path = ''
as $$
declare
  v_uid   uuid := auth.uid();
  v_today date;
begin
  select (now() at time zone public.local_zone(u.timezone))::date into v_today
  from public.users u where u.id = v_uid for update;
  if not found then
    return false;
  end if;

  if exists (select 1 from public.messages m where m.user_id = v_uid and m.metadata_json ->> 'morning' = v_today::text)
     or exists (select 1 from public.plans p where p.user_id = v_uid and p.source_type = 'onboarding' and p.start_date = v_today)
  then
    return false;
  end if;

  insert into public.messages (user_id, role, content, message_type, metadata_json)
  values (v_uid, 'assistant', p_content, 'checkin', jsonb_build_object('morning', v_today));
  return true;
end;
$$;

revoke execute on function public.add_morning_message(text) from public, anon;
grant execute on function public.add_morning_message(text) to authenticated;

commit;
-- PulseCoach is a family app, so:
--   * a new account works straight away, with no email link to find, and
--   * only a few accounts can ever be made, so strangers with the link
--     can't pile in and run up the AI bill.
-- To allow more people, change the number below and run this file again.
create or replace function public.prepare_new_account() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- One sign-up at a time, so two at once can't both take the last place
  perform pg_advisory_xact_lock(hashtext('pulsecoach.signup'));
  if (select count(*) from auth.users) >= 3 then
    raise exception 'sign-ups are closed';
  end if;
  new.email_confirmed_at := coalesce(new.email_confirmed_at, now());
  return new;
end;
$$;
revoke execute on function public.prepare_new_account() from public, anon, authenticated;

drop trigger if exists before_auth_user_created on auth.users;
create trigger before_auth_user_created before insert on auth.users
  for each row execute function public.prepare_new_account();

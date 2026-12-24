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

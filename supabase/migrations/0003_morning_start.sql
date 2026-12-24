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

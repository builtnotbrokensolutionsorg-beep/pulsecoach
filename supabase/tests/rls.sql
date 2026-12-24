-- Run after shim.sql and the migration. Any failure stops the script with an error.
\set ON_ERROR_STOP on
\set a '00000000-0000-0000-0000-00000000000a'
\set b '00000000-0000-0000-0000-00000000000b'

insert into auth.users (id, email, raw_user_meta_data) values
  (:'a', 'a@example.com', '{"display_name":"Ann"}'), (:'b', 'b@example.com', '{}');

create function public.expect_error(label text, stmt text) returns void language plpgsql as $$
begin
  begin
    execute stmt;
  exception when others then
    raise notice 'ok  blocked: % (%)', label, sqlstate;
    return;
  end;
  raise exception 'FAIL not blocked: %', label;
end $$;
create function public.expect_count(label text, query text, wanted bigint) returns void language plpgsql as $$
declare got bigint;
begin
  execute query into got;
  if got <> wanted then raise exception 'FAIL %: wanted %, got %', label, wanted, got; end if;
  raise notice 'ok  %', label;
end $$;
create function public.expect_rows(label text, stmt text, wanted bigint) returns void language plpgsql as $$
declare got bigint;
begin
  execute stmt;
  get diagnostics got = row_count;
  if got <> wanted then raise exception 'FAIL %: wanted % rows, got %', label, wanted, got; end if;
  raise notice 'ok  %', label;
end $$;

select public.expect_count('trigger and backfill made 3 profiles', 'select count(*) from public.users', 3);
select public.expect_count('sign-up name copied to profile', $q$select count(*) from public.users where display_name = 'Ann'$q$, 1);
select public.expect_count('RLS is on for all 7 tables',
  $q$select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind = 'r' and c.relrowsecurity$q$, 7);
select public.expect_count('there are exactly 7 tables',
  $q$select count(*) from pg_tables where schemaname = 'public'$q$, 7);

-- Person A adds one row everywhere
set role authenticated;
set request.jwt.claim.sub = :'a';
insert into public.plans (id, title) values ('11111111-1111-1111-1111-111111111111', 'A plan');
insert into public.messages (role, content) values ('user', 'hi');
insert into public.daily_missions (plan_id, title, category, target_date)
  values ('11111111-1111-1111-1111-111111111111', 'Walk', 'movement', current_date);
insert into public.health_logs (log_type, value_numeric, unit) values ('weight', 150, 'lb');
insert into public.weekly_recaps (week_start_date) values (current_date);
insert into public.reminders (label, schedule_type, time_local) values ('Water', 'daily', '09:00');
insert into storage.objects (bucket_id, name) values ('uploads', :'a' || '/meal.jpg');
select public.expect_rows('A can update own profile', $q$update public.users set timezone = 'America/Edmonton'$q$, 1);
select public.expect_error('A cannot change own email column', $q$update public.users set email = 'x@example.com'$q$);
select public.expect_error('A cannot insert a profile row', format('insert into public.users (id) values (%L)', gen_random_uuid()));

-- Person B sees and touches none of it
set request.jwt.claim.sub = :'b';
select public.expect_count('B sees only own profile', 'select count(*) from public.users', 1);
select public.expect_count('B sees no ' || t, format('select count(*) from public.%I', t), 0)
  from unnest(array['messages','daily_missions','health_logs','plans','weekly_recaps','reminders']) t;
select public.expect_count('B sees no uploads', 'select count(*) from storage.objects', 0);
select public.expect_rows('B cannot update ' || t, format('update public.%I set user_id = user_id', t), 0)
  from unnest(array['messages','daily_missions','health_logs','plans','weekly_recaps','reminders']) t;
select public.expect_rows('B cannot delete ' || t, format('delete from public.%I', t), 0)
  from unnest(array['messages','daily_missions','health_logs','plans','weekly_recaps','reminders']) t;
select public.expect_rows('B cannot delete A''s uploads', 'delete from storage.objects', 0);
select public.expect_error('B cannot write a row as A',
  format($q$insert into public.messages (user_id, role) values (%L, 'user')$q$, :'a'));
select public.expect_error('B cannot attach a mission to A''s plan',
  $q$insert into public.daily_missions (plan_id, title, category, target_date)
     values ('11111111-1111-1111-1111-111111111111', 'x', 'habit', current_date)$q$);
select public.expect_error('B cannot upload into A''s folder',
  format($q$insert into storage.objects (bucket_id, name) values ('uploads', %L)$q$, :'a' || '/x.jpg'));

-- Signed-out visitors get nothing
set role anon;
reset request.jwt.claim.sub;
select public.expect_error('anon cannot read ' || t, format('select count(*) from public.%I', t))
  from unnest(array['users','messages','daily_missions','health_logs','plans','weekly_recaps','reminders']) t;
select public.expect_count('anon sees no uploads', 'select count(*) from storage.objects', 0);

-- Deleting a plan keeps its missions; deleting the account removes everything
reset role;
set role authenticated;
set request.jwt.claim.sub = :'a';
delete from public.plans;
select public.expect_count('mission survives plan delete', 'select count(*) from public.daily_missions where plan_id is null', 1);
reset role;
delete from auth.users where id = :'a';
select public.expect_count('account delete clears rows',
  'select (select count(*) from public.messages) + (select count(*) from public.daily_missions) + (select count(*) from public.health_logs) + (select count(*) from public.weekly_recaps) + (select count(*) from public.reminders)', 0);
\echo ALL RLS TESTS PASSED

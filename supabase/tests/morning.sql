-- Run after progress.sql. Tests the good-morning message and who may touch the notification columns.
\set ON_ERROR_STOP on
\set e '00000000-0000-0000-0000-00000000000e'

insert into auth.users (id, email) values (:'e', 'e@example.com');
set role authenticated;
set request.jwt.claim.sub = :'e';
select public.complete_onboarding('UTC','move_more','why',null,'08:00','20:00','Starter plan','s',
  '[{"title":"Walk","category":"movement"}]'::jsonb,'welcome',null,'lb');
select public.expect_count('no morning message on the first day', $q$select public.add_morning_message('hi')::int$q$, 0);
update public.plans set start_date = start_date - 1;
select public.expect_count('one is added the next day', $q$select public.add_morning_message('Good morning')::int$q$, 1);
select public.expect_count('only once a day', $q$select public.add_morning_message('Good morning again')::int$q$, 0);
select public.expect_count('welcome + one morning message', 'select count(*) from public.messages', 2);
select public.expect_rows('can save own phone', $q$update public.users set push_subscription = '{}'$q$, 1);
select public.expect_error('cannot set the sent date', $q$update public.users set morning_nudge_on = current_date$q$);
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000d';
select public.expect_count('others cannot read the phone', 'select count(*) from public.users where push_subscription is not null', 0);

set role anon;
select public.expect_error('anon cannot add messages', $q$select public.add_morning_message('x')$q$);
set role service_role;
select public.expect_rows('the sender can mark it sent', $q$update public.users set morning_nudge_on = current_date where push_subscription is not null$q$, 1);
reset role;
\echo ALL MORNING TESTS PASSED

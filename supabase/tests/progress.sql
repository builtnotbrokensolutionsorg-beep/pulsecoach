-- Run after rls.sql. Tests onboarding, the daily roll-over, streaks and points.
\set ON_ERROR_STOP on
\set d '00000000-0000-0000-0000-00000000000d'

insert into auth.users (id, email) values (:'d', 'd@example.com');
set role authenticated;
set request.jwt.claim.sub = :'d';

create temp view answers as select $j$[{"title":"Walk","category":"movement"},{"title":"Veg","category":"meal"},{"title":"Water","category":"habit"}]$j$::jsonb as missions;

select public.expect_count('first onboarding run saves',
  $q$select public.complete_onboarding('America/Edmonton','weight_loss','why','none','08:00','20:00','Starter plan','sum',
     (select missions from answers),'welcome',180,'lb')::int$q$, 1);
select public.expect_count('second run changes nothing',
  $q$select public.complete_onboarding('UTC','move_more','x',null,'08:00','20:00','Starter plan','sum',
     (select missions from answers),'welcome',180,'lb')::int$q$, 0);
select public.expect_count('1 starter plan', $q$select count(*) from public.plans where source_type = 'onboarding'$q$, 1);
select public.expect_count('3 starter missions', 'select count(*) from public.daily_missions', 3);
select public.expect_count('1 welcome message', $q$select count(*) from public.messages where role = 'assistant'$q$, 1);
select public.expect_count('1 weight log', 'select count(*) from public.health_logs', 1);

select public.expect_count('roll-over does nothing on the same day', 'select public.carry_forward_missions()', 0);
select public.expect_count('10 points and a 1-day streak from the first log', 'select points * 1000 + streak from public.refresh_progress()', 10001);

-- Pretend the starter day was two days ago and the walk was done then and the day after
update public.daily_missions set target_date = target_date - 2, completed = (title = 'Walk');
update public.health_logs set logged_at = logged_at - interval '2 days';
insert into public.daily_missions (title, category, target_date, completed)
  values ('one-off', 'habit', (now() at time zone 'America/Edmonton')::date - 1, true);
select public.expect_count('streak counts through yesterday', 'select streak from public.refresh_progress()', 2);
select public.expect_count('roll-over repeats the 3 plan missions, not the one-off', 'select public.carry_forward_missions()', 3);
select public.expect_count('roll-over is safe to repeat', 'select public.carry_forward_missions()', 0);
select public.expect_count('new day starts unticked',
  $q$select count(*) from public.daily_missions where target_date = (now() at time zone 'America/Edmonton')::date and not completed$q$, 3);

update public.daily_missions set completed = true where title = 'Veg' and target_date = (now() at time zone 'America/Edmonton')::date;
select public.expect_count('today extends the streak', 'select streak from public.refresh_progress()', 3);
select public.expect_count('points: 1 log + 3 done missions', 'select points from public.refresh_progress()', 40);
update public.daily_missions set completed = false where title = 'Veg';
update public.daily_missions set completed = true where title = 'Veg' and target_date = (now() at time zone 'America/Edmonton')::date;
select public.expect_count('ticking off and on again earns nothing extra', 'select points from public.refresh_progress()', 40);

update public.daily_missions set target_date = target_date - 10;
update public.health_logs set logged_at = logged_at - interval '10 days';
select public.expect_count('a long gap ends the streak', 'select streak from public.refresh_progress()', 0);

update public.users set timezone = 'Not/AZone';
select public.expect_count('a bad time zone falls back instead of failing', 'select streak from public.refresh_progress()', 0);

update public.plans set is_active = false;
select public.expect_count('inactive plans do not repeat', 'select public.carry_forward_missions()', 0);

set role anon;
select public.expect_error('anon cannot onboard', $q$select public.complete_onboarding('UTC','a','b',null,'08:00','20:00','p','s','[]','w',null,'lb')$q$);
select public.expect_error('anon cannot refresh progress', 'select * from public.refresh_progress()');
reset role;
\echo ALL ONBOARDING AND PROGRESS TESTS PASSED

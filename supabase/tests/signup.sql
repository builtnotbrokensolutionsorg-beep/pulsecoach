\set ON_ERROR_STOP on
delete from auth.users;
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000f1', 'one@example.com'),
  ('00000000-0000-0000-0000-0000000000f2', 'two@example.com'),
  ('00000000-0000-0000-0000-0000000000f3', 'three@example.com');
do $$
begin
  if (select count(*) from auth.users where email_confirmed_at is not null) <> 3 then
    raise exception 'FAIL: new accounts are not switched on';
  end if;
  begin
    insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000f4', 'four@example.com');
    raise exception 'FAIL: a fourth account was allowed';
  exception when others then
    if sqlerrm <> 'sign-ups are closed' then raise; end if;
  end;
  delete from auth.users where email = 'three@example.com';
  insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000f4', 'four@example.com');
  raise notice 'ALL SIGN-UP TESTS PASSED';
end $$;

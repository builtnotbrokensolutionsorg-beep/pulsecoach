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

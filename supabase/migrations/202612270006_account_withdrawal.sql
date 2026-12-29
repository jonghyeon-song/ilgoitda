begin;

-- A previously issued JWT must lose app access as soon as its Auth user is deleted.
create or replace function public.mvp_has_access() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from auth.users u
    join private.mvp_invites i on i.email = lower(u.email)
    where u.id = auth.uid() and i.email = lower(auth.jwt() ->> 'email')
  );
$$;

create function private.remove_withdrawn_invite() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from private.mvp_invites where email = lower(old.email);
  return old;
end;
$$;

revoke all on function private.remove_withdrawn_invite() from public, anon, authenticated;

-- Auth hard deletes also cascade to the profile, books and their dependent rows.
create trigger remove_withdrawn_invite
after delete on auth.users
for each row execute function private.remove_withdrawn_invite();

commit;

begin;

create table private.mvp_activity_applause (
  book_id uuid references public.books(id) on delete cascade,
  read_on date,
  sender_id uuid references public.profiles(user_id) on delete cascade,
  record_id uuid not null references private.mvp_activity_shares(record_id) on delete cascade,
  primary key (book_id, read_on, sender_id)
);
create index on private.mvp_activity_applause (record_id);
create index on private.mvp_activity_applause (sender_id);
alter table private.mvp_activity_applause enable row level security;
revoke all on private.mvp_activity_applause from public, anon, authenticated;

create function public.mvp_activity_applause_state(p_book uuid, p_day date)
returns table(applause_count integer, applauded boolean, can_applaud boolean)
language sql stable security definer set search_path = '' as $$
  with visible as materialized (
    select a.record_id from private.mvp_visible_activity(p_book, p_day, true) a
    where p_book is not null and p_day is not null
  )
  select (
    select count(*)::integer
    from private.mvp_activity_applause reaction
    join visible v on v.record_id = reaction.record_id
    join private.mvp_activity_shares s on s.record_id = reaction.record_id
    join public.books b on b.id = reaction.book_id
    join private.mvp_follows outgoing on outgoing.follower = reaction.sender_id and outgoing.followed = b.owner_id
    where reaction.book_id = p_book and reaction.read_on = p_day
      and private.mvp_active_profile(reaction.sender_id)
      and (s.audience = 'members' or exists (
        select 1 from private.mvp_follows incoming
        where incoming.follower = b.owner_id and incoming.followed = reaction.sender_id
      ))
  ), exists (
    select 1 from private.mvp_activity_applause reaction
    join visible v on v.record_id = reaction.record_id
    where reaction.book_id = p_book and reaction.read_on = p_day and reaction.sender_id = auth.uid()
  ), b.owner_id <> auth.uid()
  from public.books b where b.id = p_book and exists (select 1 from visible);
$$;

create function public.mvp_home_feed_with_applause()
returns setof jsonb
language sql stable security invoker set search_path = '' as $$
  select (to_jsonb(f) - 'ordinality') || jsonb_build_object(
    'applause_count', s.applause_count, 'applauded', s.applauded, 'can_applaud', s.can_applaud)
  from public.mvp_home_feed() with ordinality f
  cross join lateral public.mvp_activity_applause_state(f.book_id, f.read_on) s
  order by f.ordinality;
$$;

create function public.mvp_set_activity_applause(p_book uuid, p_day date, p_applaud boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare
  sender uuid := auth.uid();
  owner uuid;
  anchor uuid;
begin
  if p_book is null or p_day is null or p_applaud is null
    or not public.mvp_has_access() or not private.mvp_active_profile(sender) then
    raise exception 'access_required' using errcode = '42501';
  end if;

  -- Share and reading changes already serialize on the book row.
  select owner_id into owner from public.books where id = p_book and activity_public for update;
  if not found or owner = sender then raise exception 'activity_not_available' using errcode = '42501'; end if;

  -- Prefer a members share when the viewer can see one. Counts require visibility of this record.
  select a.record_id into anchor
  from private.mvp_visible_activity(p_book, p_day, true) a
  join private.mvp_activity_shares s on s.record_id = a.record_id
  order by (s.audience = 'members') desc, a.created_at desc, a.record_id desc
  limit 1;
  if anchor is null then raise exception 'activity_not_available' using errcode = '42501'; end if;

  if p_applaud then
    insert into private.mvp_activity_applause (book_id, read_on, sender_id, record_id)
    values (p_book, p_day, sender, anchor)
    on conflict (book_id, read_on, sender_id) do update set record_id = excluded.record_id;
  else
    delete from private.mvp_activity_applause
    where book_id = p_book and read_on = p_day and sender_id = sender;
  end if;
end;
$$;

revoke all on function public.mvp_activity_applause_state(uuid,date), public.mvp_home_feed_with_applause(),
  public.mvp_set_activity_applause(uuid,date,boolean) from public, anon, authenticated;
grant execute on function public.mvp_activity_applause_state(uuid,date), public.mvp_home_feed_with_applause(),
  public.mvp_set_activity_applause(uuid,date,boolean) to authenticated;

commit;

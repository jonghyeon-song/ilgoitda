begin;

alter table public.books add column activity_public boolean not null default false;

create table private.mvp_follows (
  follower uuid references public.profiles(user_id) on delete cascade,
  followed uuid references public.profiles(user_id) on delete cascade,
  primary key (follower, followed),
  check (follower <> followed)
);
create index on private.mvp_follows (followed, follower);

create table private.mvp_activity_shares (
  record_id uuid primary key references public.reading_records(id) on delete cascade,
  audience text not null check (audience in ('members', 'friends')),
  in_feed boolean not null
);

alter table private.mvp_follows enable row level security;
alter table private.mvp_activity_shares enable row level security;
revoke all on private.mvp_follows, private.mvp_activity_shares from public, anon, authenticated;

create function private.mvp_active_profile(p_user uuid)
returns boolean language sql stable set search_path = '' as $$
  select exists (
    select 1 from auth.users u join private.mvp_invites i on i.email = lower(u.email)
    join public.profiles p on p.user_id = u.id where u.id = p_user
  );
$$;

create function public.mvp_people(p_query text, p_exact boolean default false)
returns table(handle text, nickname text, following boolean, follows_you boolean)
language sql stable security definer set search_path = '' as $$
  select p.handle, p.nickname, outgoing.followed is not null, incoming.follower is not null
  from public.profiles p
  left join private.mvp_follows outgoing on outgoing.follower = auth.uid() and outgoing.followed = p.user_id
  left join private.mvp_follows incoming on incoming.followed = auth.uid() and incoming.follower = p.user_id
  where private.mvp_active_profile(auth.uid()) and public.mvp_has_access()
    and p.user_id <> auth.uid() and private.mvp_active_profile(p.user_id)
    and (case when p_exact then p.handle = lower(btrim(p_query))
      when nullif(btrim(p_query), '') is null then outgoing.followed is not null or incoming.follower is not null
      else strpos(p.handle, lower(btrim(p_query))) > 0
        or strpos(lower(p.nickname), lower(btrim(p_query))) > 0 end)
  order by p.handle limit 30;
$$;

create function public.mvp_set_follow(p_handle text, p_follow boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare
  viewer uuid := auth.uid();
  target uuid;
begin
  if not public.mvp_has_access() or not private.mvp_active_profile(viewer) then
    raise exception 'access_required' using errcode = '42501';
  end if;
  select p.user_id into target from public.profiles p
    where p.handle = p_handle and p.user_id <> viewer and private.mvp_active_profile(p.user_id);
  if target is null or p_follow is null then raise exception 'profile_not_found' using errcode = '42501'; end if;
  if p_follow then
    insert into private.mvp_follows values (viewer, target) on conflict do nothing;
  else
    delete from private.mvp_follows where follower = viewer and followed = target;
  end if;
end;
$$;

create function public.mvp_set_book_audience(p_book uuid, p_public boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.mvp_has_access() or p_public is null then
    raise exception 'access_required' using errcode = '42501';
  end if;
  update public.books set activity_public = p_public where owner_id = auth.uid() and id = p_book;
  if not found then raise exception 'book_not_found' using errcode = '42501'; end if;
  if not p_public then
    delete from private.mvp_activity_shares s using public.reading_records r
      where s.record_id = r.id and r.owner_id = auth.uid() and r.book_id = p_book;
  end if;
end;
$$;

create function public.mvp_activity_share(p_record uuid)
returns table(audience text, in_feed boolean)
language sql stable security definer set search_path = '' as $$
  select coalesce(s.audience, 'private'), coalesce(s.in_feed, false)
  from public.reading_records r left join private.mvp_activity_shares s on s.record_id = r.id
  where r.id = p_record and r.owner_id = auth.uid() and public.mvp_has_access();
$$;

create function public.mvp_set_activity_share(p_book uuid, p_record uuid, p_audience text, p_in_feed boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare
  can_share boolean;
begin
  if not public.mvp_has_access() then raise exception 'access_required' using errcode = '42501'; end if;
  select activity_public into can_share from public.books where owner_id = auth.uid() and id = p_book for update;
  if not found or not exists (
    select 1 from public.reading_records where id = p_record and book_id = p_book and owner_id = auth.uid()
  ) then raise exception 'record_not_found' using errcode = '42501'; end if;

  if p_audience = 'private' then
    delete from private.mvp_activity_shares where record_id = p_record;
  elsif can_share and p_audience in ('members', 'friends') and p_in_feed is not null then
    insert into private.mvp_activity_shares values (p_record, p_audience, p_in_feed)
      on conflict (record_id) do update set audience = excluded.audience, in_feed = excluded.in_feed;
  else
    raise exception 'invalid_audience' using errcode = '22023';
  end if;
end;
$$;

create function private.mvp_visible_activity(p_book uuid, p_day date, p_feed boolean)
returns table(book_id uuid, read_on date, title text, author text, total_pages integer,
  handle text, nickname text, seconds integer, pages integer, end_page integer,
  completed boolean, note text, created_at timestamptz, record_id uuid)
language sql stable set search_path = '' as $$
  select b.id, r.read_on, b.title, b.author, b.total_pages, p.handle, p.nickname,
    r.duration_seconds, r.pages_read, r.reported_page, r.completed, r.note, r.created_at, r.id
  from private.mvp_activity_shares s
  join public.reading_records r on r.id = s.record_id
  join public.books b on b.id = r.book_id and b.owner_id = r.owner_id
  join public.profiles p on p.user_id = r.owner_id
  left join private.mvp_follows outgoing on outgoing.follower = auth.uid() and outgoing.followed = r.owner_id
  left join private.mvp_follows incoming on incoming.followed = auth.uid() and incoming.follower = r.owner_id
  where public.mvp_has_access() and private.mvp_active_profile(auth.uid())
    and b.activity_public and private.mvp_active_profile(r.owner_id)
    and (p_book is null or b.id = p_book) and (p_day is null or r.read_on = p_day)
    and (not p_feed or (s.in_feed and (r.owner_id = auth.uid() or outgoing.followed is not null)))
    and (r.owner_id = auth.uid() or s.audience = 'members'
      or (outgoing.followed is not null and incoming.follower is not null));
$$;

create function public.mvp_home_feed()
returns table(book_id uuid, read_on date, title text, author text, total_pages integer,
  handle text, nickname text, seconds bigint, pages bigint, end_page integer,
  completed boolean, note text, items integer)
language sql stable security definer set search_path = '' as $$
  select a.book_id, a.read_on, a.title, a.author, a.total_pages, a.handle, a.nickname,
    sum(a.seconds), sum(a.pages),
    (array_agg(a.end_page order by a.created_at desc, a.record_id desc) filter (where a.end_page is not null))[1],
    bool_or(a.completed),
    (array_agg(a.note order by a.created_at desc, a.record_id desc) filter (where a.note <> ''))[1],
    count(*)::integer
  from private.mvp_visible_activity(null, null, true) a
  group by a.book_id, a.read_on, a.title, a.author, a.total_pages, a.handle, a.nickname
  order by max(a.created_at) desc, a.book_id, a.read_on limit 30;
$$;

create function public.mvp_activity_detail(p_book uuid, p_day date, p_feed boolean default false)
returns table(book_id uuid, read_on date, title text, author text, total_pages integer,
  handle text, nickname text, seconds integer, pages integer, end_page integer,
  completed boolean, note text, created_at timestamptz, record_id uuid)
language sql stable security definer set search_path = '' as $$
  select * from private.mvp_visible_activity(p_book, p_day, p_feed) a
  where p_book is not null and p_day is not null
  order by a.created_at desc, a.record_id desc;
$$;

revoke all on function private.mvp_active_profile(uuid), private.mvp_visible_activity(uuid,date,boolean)
  from public, anon, authenticated;
revoke all on function public.mvp_people(text,boolean), public.mvp_set_follow(text,boolean),
  public.mvp_set_book_audience(uuid,boolean), public.mvp_activity_share(uuid),
  public.mvp_set_activity_share(uuid,uuid,text,boolean), public.mvp_home_feed(),
  public.mvp_activity_detail(uuid,date,boolean) from public, anon, authenticated;
grant execute on function public.mvp_people(text,boolean), public.mvp_set_follow(text,boolean),
  public.mvp_set_book_audience(uuid,boolean), public.mvp_activity_share(uuid),
  public.mvp_set_activity_share(uuid,uuid,text,boolean), public.mvp_home_feed(),
  public.mvp_activity_detail(uuid,date,boolean) to authenticated;

commit;

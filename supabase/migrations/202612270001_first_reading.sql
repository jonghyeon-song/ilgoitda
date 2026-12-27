create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table private.mvp_invites (
  email text primary key check (email = lower(btrim(email)))
);
revoke all on private.mvp_invites from public, anon, authenticated;

create table public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  handle text not null unique check (handle ~ '^[a-z0-9][a-z0-9-]{1,23}$'),
  nickname text not null check (char_length(btrim(nickname)) between 1 and 40)
);
create table public.books (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(user_id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 120),
  author text not null check (char_length(btrim(author)) between 1 and 120),
  total_pages integer not null check (total_pages between 1 and 10000),
  current_page integer not null default 0 check (current_page between 0 and total_pages),
  created_at timestamptz not null default now(),
  unique (owner_id, id)
);
create table public.reading_records (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null,
  book_id uuid not null,
  request_id uuid not null,
  read_on date not null,
  duration_seconds integer not null check (duration_seconds between 0 and 86400),
  pages_read integer not null check (pages_read >= 0),
  end_page integer not null check (end_page >= 0),
  completed boolean not null,
  note text not null default '' check (char_length(note) <= 150),
  created_at timestamptz not null default now(),
  foreign key (owner_id, book_id) references public.books(owner_id, id) on delete cascade,
  unique (owner_id, request_id),
  check (duration_seconds > 0 or pages_read > 0)
);
create index books_owner_created_idx on public.books(owner_id, created_at desc);
create index reading_owner_date_idx on public.reading_records(owner_id, read_on);
create index reading_book_created_idx on public.reading_records(book_id, created_at desc);

create function public.mvp_has_access() returns boolean
language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and exists (
    select 1 from private.mvp_invites where email = lower(auth.jwt() ->> 'email')
  );
$$;
revoke all on function public.mvp_has_access() from public, anon, authenticated;
grant execute on function public.mvp_has_access() to authenticated;

alter table public.profiles enable row level security;
alter table public.books enable row level security;
alter table public.reading_records enable row level security;

revoke all on public.profiles, public.books, public.reading_records from public, anon, authenticated;
grant select on public.profiles, public.books, public.reading_records to authenticated;
create policy read_own_profile on public.profiles for select to authenticated
  using (user_id = (select auth.uid()) and (select public.mvp_has_access()));
create policy read_own_books on public.books for select to authenticated
  using (owner_id = (select auth.uid()) and (select public.mvp_has_access()));
create policy read_own_records on public.reading_records for select to authenticated
  using (owner_id = (select auth.uid()) and (select public.mvp_has_access()));

create function public.create_mvp_profile(p_handle text, p_nickname text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.mvp_has_access() then raise exception 'invite_required' using errcode = '42501'; end if;
  insert into public.profiles(user_id, handle, nickname)
  values (auth.uid(), lower(btrim(p_handle)), btrim(p_nickname))
  on conflict (user_id) do nothing;
end;
$$;

create function public.create_mvp_book(p_title text, p_author text, p_total_pages integer) returns uuid
language plpgsql security definer set search_path = '' as $$
declare new_id uuid;
begin
  if not public.mvp_has_access() then raise exception 'invite_required' using errcode = '42501'; end if;
  if not exists (select 1 from public.profiles where user_id = auth.uid()) then
    raise exception 'profile_required' using errcode = '42501';
  end if;
  insert into public.books(owner_id,title,author,total_pages)
  values (auth.uid(),btrim(p_title),btrim(p_author),p_total_pages) returning id into new_id;
  return new_id;
end;
$$;

create function public.save_mvp_reading(
  p_book_id uuid, p_request_id uuid, p_duration_seconds integer, p_end_page integer, p_note text
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  owned_book public.books%rowtype;
  existing public.reading_records%rowtype;
  next_page integer;
  new_id uuid;
begin
  if not public.mvp_has_access() then raise exception 'invite_required' using errcode = '42501'; end if;
  select * into owned_book from public.books where id=p_book_id and owner_id=auth.uid() for update;
  if not found then raise exception 'book_not_found' using errcode = '42501'; end if;

  select * into existing from public.reading_records where owner_id=auth.uid() and request_id=p_request_id;
  if found then
    if existing.book_id <> p_book_id or existing.duration_seconds <> p_duration_seconds
      or (p_end_page is not null and existing.end_page <> p_end_page)
      or existing.note <> coalesce(btrim(p_note),'') then
      raise exception 'request_conflict' using errcode = '23505';
    end if;
    return existing.id;
  end if;

  next_page := coalesce(p_end_page, owned_book.current_page);
  if p_duration_seconds is null or p_duration_seconds not between 0 and 86400
    or next_page not between owned_book.current_page and owned_book.total_pages
    or (p_duration_seconds=0 and next_page=owned_book.current_page) then
    raise exception 'invalid_reading' using errcode = '22023';
  end if;
  insert into public.reading_records
    (owner_id,book_id,request_id,read_on,duration_seconds,pages_read,end_page,completed,note)
  values (
    auth.uid(),p_book_id,p_request_id,(now() at time zone 'Asia/Seoul')::date,p_duration_seconds,
    next_page-owned_book.current_page,next_page,
    owned_book.current_page<owned_book.total_pages and next_page=owned_book.total_pages,
    coalesce(btrim(p_note),'')
  ) returning id into new_id;
  update public.books set current_page=next_page where id=p_book_id and owner_id=auth.uid();
  return new_id;
end;
$$;

create function public.mvp_reading_stats(p_from date, p_to date)
returns table(read_on date, seconds bigint, pages bigint, completed bigint)
language sql stable security invoker set search_path = '' as $$
  select r.read_on, sum(r.duration_seconds), sum(r.pages_read),
    count(*) filter (where r.completed)
  from public.reading_records r
  where r.owner_id = auth.uid() and r.read_on between p_from and p_to and p_to - p_from between 0 and 366
  group by r.read_on order by r.read_on;
$$;

revoke all on function public.create_mvp_profile(text,text), public.create_mvp_book(text,text,integer),
  public.save_mvp_reading(uuid,uuid,integer,integer,text), public.mvp_reading_stats(date,date)
  from public, anon, authenticated;
grant execute on function public.create_mvp_profile(text,text), public.create_mvp_book(text,text,integer),
  public.save_mvp_reading(uuid,uuid,integer,integer,text), public.mvp_reading_stats(date,date) to authenticated;

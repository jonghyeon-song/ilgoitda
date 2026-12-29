begin;

alter table public.reading_records
  add column reported_page integer check (reported_page >= 0),
  add column position_only boolean not null default false,
  add column original_timer_seconds integer check (original_timer_seconds between 0 and 86400),
  add column edit_version integer not null default 0;

update public.reading_records set reported_page = end_page where pages_read > 0;
alter table public.reading_records drop constraint reading_records_check;
alter table public.reading_records
  add constraint reading_record_has_input check (duration_seconds > 0 or reported_page is not null),
  add constraint reading_position_has_page check (not position_only or reported_page is not null);

-- Keep a receipt after deletion so a delayed submission cannot recreate the record.
create table private.mvp_reading_receipts (
  owner_id uuid not null,
  book_id uuid not null,
  request_id uuid not null,
  record_id uuid not null,
  end_page integer not null,
  fingerprint bytea not null,
  primary key (owner_id, request_id),
  foreign key (owner_id, book_id) references public.books(owner_id, id) on delete cascade
);
alter table private.mvp_reading_receipts enable row level security;
revoke all on private.mvp_reading_receipts from public, anon, authenticated;

insert into private.mvp_reading_receipts
select owner_id, book_id, request_id, id, end_page,
  sha256(convert_to(jsonb_build_array(duration_seconds, note)::text, 'UTF8'))
from public.reading_records;

create function private.recalculate_mvp_reading(p_owner uuid, p_book uuid, p_total integer)
returns void language sql set search_path = '' as $$
  with ordered as (
    select id, reported_page, position_only,
      row_number() over history as step,
      count(*) filter (where position_only) over history as segment
    from public.reading_records
    where owner_id = p_owner and book_id = p_book
    window history as (order by read_on, created_at, id rows unbounded preceding)
  ), positions as (
    -- A position correction starts a new segment. Ordinary records only advance its high-water page.
    select id, step, position_only, coalesce(max(reported_page) over (
      partition by segment order by step rows unbounded preceding
    ), 0) as page
    from ordered
  ), replay as (
    select *, lag(page, 1, 0) over (order by step) as previous_page
    from positions
  ), final_position as (
    select page from replay order by step desc limit 1
  ), completion as (
    select max(step) as step from replay
    where previous_page < p_total and page = p_total and (select page from final_position) = p_total
  ), updated as (
    update public.reading_records as record
    set end_page = r.page,
      pages_read = case when r.position_only then 0 else r.page - r.previous_page end,
      completed = coalesce(r.step = c.step, false)
    from replay r cross join completion c
    where record.id = r.id and record.owner_id = p_owner and record.book_id = p_book
      and (record.end_page, record.pages_read, record.completed)
        is distinct from (
          r.page, case when r.position_only then 0 else r.page - r.previous_page end, coalesce(r.step = c.step, false)
        )
    returning record.id
  )
  update public.books set current_page = coalesce((select page from final_position), 0)
    where id = p_book and owner_id = p_owner;
$$;
revoke all on function private.recalculate_mvp_reading(uuid,uuid,integer) from public, anon, authenticated;

drop function public.save_mvp_reading(uuid,uuid,integer,integer,text);
create function public.save_mvp_reading(
  p_book_id uuid, p_request_id uuid, p_duration_seconds integer, p_end_page integer, p_note text,
  p_original_timer_seconds integer default null
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  caller uuid := auth.uid();
  owned_book public.books%rowtype;
  receipt private.mvp_reading_receipts%rowtype;
  normalized_note text := coalesce(btrim(p_note), '');
  submitted_fingerprint bytea := sha256(convert_to(jsonb_build_array(p_duration_seconds, normalized_note)::text, 'UTF8'));
  next_page integer;
  new_id uuid;
  recorded_at timestamptz;
begin
  if not public.mvp_has_access() then raise exception 'invite_required' using errcode = '42501'; end if;
  select * into owned_book from public.books where id = p_book_id and owner_id = caller for update;
  if not found then raise exception 'book_not_found' using errcode = '42501'; end if;

  select * into receipt from private.mvp_reading_receipts where owner_id = caller and request_id = p_request_id;
  if found then
    if receipt.book_id <> p_book_id or receipt.fingerprint <> submitted_fingerprint
      or (p_end_page is not null and receipt.end_page <> p_end_page) then
      raise exception 'request_conflict' using errcode = '23505';
    end if;
    if not exists (select 1 from public.reading_records where id = receipt.record_id and owner_id = caller) then
      raise exception 'record_deleted' using errcode = '22023';
    end if;
    return receipt.record_id;
  end if;

  next_page := coalesce(p_end_page, owned_book.current_page);
  if p_duration_seconds is null or p_duration_seconds not between 0 and 86400
    or next_page not between owned_book.current_page and owned_book.total_pages
    or (p_duration_seconds = 0 and next_page = owned_book.current_page) then
    raise exception 'invalid_reading' using errcode = '22023';
  end if;

  recorded_at := clock_timestamp();
  insert into public.reading_records (
    owner_id, book_id, request_id, read_on, duration_seconds, pages_read, end_page, completed, note,
    reported_page, original_timer_seconds, created_at
  ) values (
    caller, p_book_id, p_request_id, (recorded_at at time zone 'Asia/Seoul')::date, p_duration_seconds,
    next_page - owned_book.current_page, next_page,
    owned_book.current_page < owned_book.total_pages and next_page = owned_book.total_pages,
    normalized_note, p_end_page, p_original_timer_seconds, recorded_at
  ) returning id into new_id;
  insert into private.mvp_reading_receipts
  values (caller, p_book_id, p_request_id, new_id, next_page, submitted_fingerprint);
  update public.books set current_page = next_page where id = p_book_id and owner_id = caller;
  return new_id;
end;
$$;

create function public.edit_mvp_reading(
  p_book_id uuid, p_record_id uuid, p_version integer, p_read_on date,
  p_duration_seconds integer, p_end_page integer, p_position_only boolean, p_note text
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  caller uuid := auth.uid();
  total integer;
  current_version integer;
begin
  if not public.mvp_has_access() then raise exception 'invite_required' using errcode = '42501'; end if;
  select total_pages into total from public.books where id = p_book_id and owner_id = caller for update;
  if not found then raise exception 'record_not_found' using errcode = '42501'; end if;
  select edit_version into current_version from public.reading_records
    where id = p_record_id and book_id = p_book_id and owner_id = caller;
  if not found then raise exception 'record_not_found' using errcode = '42501'; end if;
  if p_version is distinct from current_version then raise exception 'stale_record' using errcode = 'P0001'; end if;

  if p_read_on is null or p_read_on not between date '0001-01-01' and (now() at time zone 'Asia/Seoul')::date
    or p_duration_seconds is null or p_duration_seconds not between 0 and 86400
    or p_end_page not between 0 and total or p_position_only is null
    or (p_end_page is null and (p_position_only or p_duration_seconds = 0))
    or char_length(btrim(p_note)) > 150 then
    raise exception 'invalid_reading' using errcode = '22023';
  end if;

  update public.reading_records
  set read_on = p_read_on, duration_seconds = p_duration_seconds, reported_page = p_end_page,
    position_only = p_position_only, note = coalesce(btrim(p_note), ''), edit_version = edit_version + 1
  where id = p_record_id and book_id = p_book_id and owner_id = caller;
  perform private.recalculate_mvp_reading(caller, p_book_id, total);
end;
$$;

create function public.delete_mvp_reading(p_book_id uuid, p_record_id uuid, p_version integer)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  caller uuid := auth.uid();
  total integer;
  current_version integer;
begin
  if not public.mvp_has_access() then raise exception 'invite_required' using errcode = '42501'; end if;
  select total_pages into total from public.books where id = p_book_id and owner_id = caller for update;
  if not found then raise exception 'record_not_found' using errcode = '42501'; end if;
  select edit_version into current_version from public.reading_records
    where id = p_record_id and book_id = p_book_id and owner_id = caller;
  if not found then raise exception 'record_not_found' using errcode = '42501'; end if;
  if p_version is distinct from current_version then raise exception 'stale_record' using errcode = 'P0001'; end if;

  delete from public.reading_records where id = p_record_id and book_id = p_book_id and owner_id = caller;
  perform private.recalculate_mvp_reading(caller, p_book_id, total);
end;
$$;

create or replace function public.mvp_reading_stats(p_from date, p_to date)
returns table(read_on date, seconds bigint, pages bigint, completed bigint)
language sql stable security invoker set search_path = '' as $$
  select r.read_on, sum(r.duration_seconds), sum(r.pages_read),
    count(*) filter (where r.completed)
  from public.reading_records r
  where r.owner_id = auth.uid() and r.read_on between p_from and p_to and p_to - p_from between 0 and 366
  group by r.read_on
  having bool_or(r.duration_seconds > 0 or r.pages_read > 0 or r.completed)
  order by r.read_on;
$$;

revoke all on function public.save_mvp_reading(uuid,uuid,integer,integer,text,integer),
  public.edit_mvp_reading(uuid,uuid,integer,date,integer,integer,boolean,text),
  public.delete_mvp_reading(uuid,uuid,integer) from public, anon, authenticated;
grant execute on function public.save_mvp_reading(uuid,uuid,integer,integer,text,integer),
  public.edit_mvp_reading(uuid,uuid,integer,date,integer,integer,boolean,text),
  public.delete_mvp_reading(uuid,uuid,integer) to authenticated;

commit;

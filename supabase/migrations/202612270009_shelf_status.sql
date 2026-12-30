begin;

alter table public.books add column shelf_override text
  check (shelf_override in ('paused', 'stopped'));

create function public.mvp_shelf()
returns table(id uuid, title text, author text, current_page integer, total_pages integer,
  shelf_status text, last_read_on date, seconds bigint, completed_on date, created_at timestamptz)
language sql stable security invoker set search_path = '' as $$
  select b.id, b.title, b.author, b.current_page, b.total_pages,
    case
      when b.current_page = b.total_pages then 'completed'
      when b.shelf_override is not null then b.shelf_override
      when b.current_page > 0 or history.last_read_on is not null then 'reading'
      else 'wanted'
    end,
    history.last_read_on, coalesce(history.seconds, 0), history.completed_on, b.created_at
  from public.books b
  cross join lateral (
    select max(r.read_on) filter (where r.duration_seconds > 0 or r.pages_read > 0) as last_read_on,
      sum(r.duration_seconds) as seconds,
      max(r.read_on) filter (where r.completed) as completed_on
    from public.reading_records r where r.book_id = b.id and r.owner_id = b.owner_id
  ) history
  where b.owner_id = auth.uid()
  order by history.last_read_on desc nulls last, b.created_at desc, b.id desc;
$$;

create function public.mvp_set_shelf_status(p_book uuid, p_override text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.mvp_has_access() then raise exception 'access_required' using errcode = '42501'; end if;
  if p_override is not null and p_override not in ('paused', 'stopped') then
    raise exception 'invalid_status' using errcode = '22023';
  end if;
  update public.books set shelf_override = p_override
  where id = p_book and owner_id = auth.uid() and current_page < total_pages;
  if not found then raise exception 'book_not_available' using errcode = '42501'; end if;
end;
$$;

revoke all on function public.mvp_shelf(), public.mvp_set_shelf_status(uuid,text) from public, anon, authenticated;
grant execute on function public.mvp_shelf(), public.mvp_set_shelf_status(uuid,text) to authenticated;

commit;

begin;

create function public.mvp_continue_reading()
returns table(id uuid, title text, author text, current_page integer, total_pages integer)
language sql stable security invoker set search_path = '' as $$
  select b.id, b.title, b.author, b.current_page, b.total_pages
  from public.books b
  left join lateral (
    select r.read_on, r.created_at
    from public.reading_records r
    where r.book_id = b.id and r.owner_id = b.owner_id
    order by r.read_on desc, r.created_at desc, r.id desc
    limit 1
  ) recent on true
  where b.owner_id = auth.uid() and b.current_page < b.total_pages
  order by recent.read_on desc nulls last, recent.created_at desc nulls last,
    b.created_at desc, b.id desc
  limit 1;
$$;

revoke all on function public.mvp_continue_reading() from public, anon, authenticated;
grant execute on function public.mvp_continue_reading() to authenticated;

commit;

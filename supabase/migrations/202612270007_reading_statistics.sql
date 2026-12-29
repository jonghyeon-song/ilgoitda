begin;

-- Read all three views in the same MVCC snapshot.
create function public.mvp_statistics_view(p_from date, p_to date, p_heat_from date, p_heat_to date)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'period', coalesce((
      select jsonb_agg(d order by d.read_on) from public.mvp_reading_stats(p_from, p_to) d
    ), '[]'::jsonb),
    'heatmap', coalesce((
      select jsonb_agg(d order by d.read_on) from public.mvp_reading_stats(p_heat_from, p_heat_to) d
    ), '[]'::jsonb),
    'completed_books', coalesce((
      select jsonb_agg(c order by c.read_on desc, c.book_id)
      from (
        select b.id as book_id, b.title, b.author, max(r.read_on) as read_on
        from public.reading_records r
        join public.books b on b.id = r.book_id
        where r.owner_id = auth.uid() and r.completed
          and r.read_on >= date_trunc('year', now() at time zone 'Asia/Seoul')::date
          and r.read_on <= (now() at time zone 'Asia/Seoul')::date
        group by b.id, b.title, b.author
      ) c
    ), '[]'::jsonb)
  );
$$;

revoke all on function public.mvp_statistics_view(date,date,date,date) from public, anon, authenticated;
grant execute on function public.mvp_statistics_view(date,date,date,date) to authenticated;

commit;

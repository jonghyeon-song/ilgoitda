begin;

-- Keep streaks, daily aggregates and completed books in the same snapshot.
create or replace function public.mvp_statistics_view(p_from date, p_to date, p_heat_from date, p_heat_to date)
returns jsonb language sql stable security invoker set search_path = '' as $$
  with clock as (
    select (now() at time zone 'Asia/Seoul')::date as today
  ), reading_days as (
    -- Durations and pages are nonnegative, so any positive row makes the day count.
    select distinct r.read_on
    from public.reading_records r cross join clock c
    where r.owner_id = auth.uid() and r.read_on <= c.today
      and (r.duration_seconds > 0 or r.pages_read > 0)
  ), grouped_days as (
    select read_on, read_on - row_number() over (order by read_on)::integer as run
    from reading_days
  ), runs as (
    select min(read_on) as first_day, max(read_on) as last_day, count(*)::integer as days
    from grouped_days
    group by run
  ), streaks as (
    select
      coalesce(max(r.days) filter (where r.last_day >= c.today - 1), 0) as current_days,
      coalesce(max(r.days), 0) as longest_days,
      coalesce(max(least(r.last_day, p_to) - greatest(r.first_day, p_from) + 1)
        filter (where r.first_day <= p_to and r.last_day >= p_from and p_to - p_from between 0 and 366), 0)
        as period_longest_days
    from runs r cross join clock c
  )
  select jsonb_build_object(
    'streaks', (select to_jsonb(s) from streaks s),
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

commit;

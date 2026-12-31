begin;

create table private.mvp_reminder_preferences (
  user_id uuid primary key references public.profiles(user_id) on delete cascade,
  enabled boolean not null,
  weekdays smallint[] not null check (
    weekdays <@ array[1,2,3,4,5,6,7]::smallint[]
    and array_position(weekdays, null) is null
    and cardinality(weekdays) <= 7
  ),
  reminder_time time not null check (reminder_time < '24:00'),
  check (not enabled or cardinality(weekdays) > 0)
);

create table private.mvp_reading_reminders (
  user_id uuid references public.profiles(user_id) on delete cascade,
  reminder_day date,
  created_at timestamptz not null default now(),
  read_at timestamptz,
  primary key (user_id, reminder_day)
);

alter table private.mvp_reminder_preferences enable row level security;
alter table private.mvp_reading_reminders enable row level security;

revoke all on private.mvp_reminder_preferences, private.mvp_reading_reminders from public, anon, authenticated;

create function private.mvp_reminder_allowed() returns boolean
language sql stable set search_path = '' as $$
  select public.mvp_has_access() and exists (
    select 1 from public.profiles where user_id = auth.uid()
  );
$$;

create function public.mvp_reminder_settings()
returns table(enabled boolean, weekdays smallint[], reminder_time time)
language sql stable security definer set search_path = '' as $$
  select coalesce(p.enabled, true), coalesce(p.weekdays, array[1,2,3,4,5,6,7]::smallint[]),
    coalesce(p.reminder_time, '21:00'::time)
  from (select auth.uid() as id) viewer
  left join private.mvp_reminder_preferences p on p.user_id = viewer.id
  where private.mvp_reminder_allowed();
$$;

create function public.mvp_save_reminder_settings(p_enabled boolean, p_weekdays smallint[], p_time time)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.mvp_reminder_allowed() then raise exception 'access_required' using errcode = '42501'; end if;
  insert into private.mvp_reminder_preferences(user_id, enabled, weekdays, reminder_time)
  values (auth.uid(), p_enabled, p_weekdays, p_time)
  on conflict (user_id) do update set enabled = excluded.enabled, weekdays = excluded.weekdays,
    reminder_time = excluded.reminder_time;
end;
$$;

create function public.mvp_notification_unread() returns integer
language sql stable security definer set search_path = '' as $$
  select count(*)::integer from private.mvp_reading_reminders
  where user_id = auth.uid() and read_at is null and private.mvp_reminder_allowed();
$$;

-- Only the public wrapper can supply production time.
create function private.mvp_check_reminder(p_now timestamptz, p_timer_running boolean)
returns void language sql security definer set search_path = '' as $$
  insert into private.mvp_reading_reminders(user_id, reminder_day, created_at)
  select auth.uid(), local_clock.local_time::date, p_now
  from public.mvp_reminder_settings() p
  cross join (select p_now at time zone 'Asia/Seoul' as local_time) local_clock
  where p.enabled and p_timer_running is false
    and extract(isodow from local_clock.local_time)::smallint = any(p.weekdays)
    and local_clock.local_time::time >= p.reminder_time
    and not exists (
      select 1 from public.reading_records r
      where r.owner_id = auth.uid() and r.read_on = local_clock.local_time::date
    )
  on conflict (user_id, reminder_day) do nothing;
$$;

create function public.mvp_check_reminder(p_timer_running boolean) returns integer
language plpgsql security definer set search_path = '' as $$
begin
  perform private.mvp_check_reminder(now(), p_timer_running);
  return public.mvp_notification_unread();
end;
$$;

create function public.mvp_notification_inbox(p_offset integer)
returns table(reminder_day date, created_at timestamptz, read_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select r.reminder_day, r.created_at, r.read_at
  from private.mvp_reading_reminders r
  where r.user_id = auth.uid() and private.mvp_reminder_allowed()
  order by r.reminder_day desc
  limit 21 offset greatest(p_offset, 0);
$$;

create function public.mvp_read_reminders(p_day date)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if not private.mvp_reminder_allowed() then return false; end if;
  update private.mvp_reading_reminders
    set read_at = coalesce(read_at, now())
    where user_id = auth.uid() and (p_day is null or reminder_day = p_day);
  return found;
end;
$$;

revoke all on function private.mvp_reminder_allowed(), private.mvp_check_reminder(timestamptz,boolean)
  from public, anon, authenticated;
revoke all on function public.mvp_reminder_settings(), public.mvp_save_reminder_settings(boolean,smallint[],time),
  public.mvp_notification_unread(), public.mvp_check_reminder(boolean), public.mvp_notification_inbox(integer),
  public.mvp_read_reminders(date) from public, anon, authenticated;
grant execute on function public.mvp_reminder_settings(), public.mvp_save_reminder_settings(boolean,smallint[],time),
  public.mvp_notification_unread(), public.mvp_check_reminder(boolean), public.mvp_notification_inbox(integer),
  public.mvp_read_reminders(date) to authenticated;

commit;

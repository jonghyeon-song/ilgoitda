create function public.mvp_viewer_context() returns jsonb
language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'allowed', access.allowed,
    'profile', case when access.allowed then (
      select jsonb_build_object('handle', p.handle, 'nickname', p.nickname)
      from public.profiles p
      where p.user_id = (select auth.uid())
    ) end
  )
  from (select public.mvp_has_access() as allowed) access;
$$;

revoke all on function public.mvp_viewer_context() from public, anon, authenticated;
grant execute on function public.mvp_viewer_context() to authenticated;

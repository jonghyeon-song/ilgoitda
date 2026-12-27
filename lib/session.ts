import {redirect} from 'next/navigation'
import {config, database} from './supabase'

export async function optionalSession() {
  if (!config()) return null
  const db = await database()
  const {data: {user}} = await db.auth.getUser()
  if (!user) return null
  const {data: allowed, error: accessError} = await db.rpc('mvp_has_access')
  if (accessError) throw new Error('초대 상태를 확인할 수 없어요.')
  if (!allowed) return {db, user, allowed:false as const, profile:null}
  const {data: profile, error} = await db.from('profiles').select('handle,nickname').eq('user_id',user.id).maybeSingle<{handle:string,nickname:string}>()
  if (error) throw new Error('프로필을 불러오지 못했어요.')
  return {db, user, allowed:true as const, profile}
}

export async function session(requireProfile = true) {
  const viewer = await optionalSession()
  if (!viewer) redirect('/')
  if (!viewer.allowed) redirect('/?error=invite')
  if (requireProfile && !viewer.profile) redirect('/')
  return viewer
}

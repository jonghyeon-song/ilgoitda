import {redirect} from 'next/navigation'
import {config, database} from './supabase'

type ViewerContext = {
  allowed: boolean
  profile: {handle: string, nickname: string} | null
}

export async function optionalSession(requireFreshUser = false) {
  if (!config()) return null
  const db = await database()
  const userId = requireFreshUser
    ? (await db.auth.getUser()).data.user?.id
    : (await db.auth.getClaims()).data?.claims.sub
  if (!userId) return null

  const {data, error} = await db.rpc('mvp_viewer_context')
  const context = data as ViewerContext | null
  if (error || !context) throw new Error('초대 상태와 프로필을 불러오지 못했어요.')
  return {db, userId, ...context}
}

export async function session({requireProfile = true, requireFreshUser = false} = {}) {
  const viewer = await optionalSession(requireFreshUser)
  if (!viewer) redirect('/')
  if (!viewer.allowed) redirect('/?error=invite')
  if (requireProfile && !viewer.profile) redirect('/')
  return viewer
}

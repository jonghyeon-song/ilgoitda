import {redirect} from 'next/navigation'
import {cache} from 'react'
import {config, database} from './supabase'

type ViewerContext = {
  allowed: boolean
  profile: {handle: string, nickname: string} | null
}

async function loadSession(requireFreshUser: boolean) {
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

export const optionalSession = cache(() => loadSession(false))

export async function session({requireProfile = true, requireFreshUser = false} = {}) {
  const viewer = requireFreshUser ? await loadSession(true) : await optionalSession()
  if (!viewer) redirect('/')
  if (!viewer.allowed) redirect('/?error=invite')
  if (requireProfile && !viewer.profile) redirect('/')
  return viewer
}

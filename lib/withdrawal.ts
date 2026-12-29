import {createHmac, timingSafeEqual} from 'node:crypto'
import {createClient} from '@supabase/supabase-js'
import {cookies} from 'next/headers'
import {config, database} from './supabase'

const cookieName = 'mvp-withdrawal'
const lifetime = 300

export function withdrawalAuth() {
  return database('mvp-withdrawal-oauth')
}

export function withdrawalAdmin() {
  const settings = config()
  const secret = process.env.SUPABASE_SECRET_KEY
  if (!settings || !secret || secret === settings.key) return null
  return createClient(settings.url, secret, {auth: {persistSession: false, autoRefreshToken: false}})
}

type Stage = 'pending' | 'confirmed'

async function sessionId(db: Awaited<ReturnType<typeof database>>, userId: string) {
  const claims = (await db.auth.getClaims()).data?.claims
  return claims?.sub === userId && typeof claims.session_id === 'string' ? claims.session_id : null
}

function signature(stage: Stage, userId: string, session: string, expires: number) {
  const secret = process.env.SUPABASE_SECRET_KEY
  if (!secret) return null
  return createHmac('sha256', secret).update(JSON.stringify([cookieName, stage, userId, session, expires])).digest()
}

export async function setWithdrawal(stage: Stage, db: Awaited<ReturnType<typeof database>>, userId: string) {
  const session = await sessionId(db, userId)
  if (!session) return false
  const expires = Date.now() + lifetime * 1000
  const proof = signature(stage, userId, session, expires)
  if (!proof) return false
  const jar = await cookies()
  jar.set(cookieName, expires + '.' + proof.toString('hex'), {
    httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: lifetime,
  })
  return true
}

export async function hasWithdrawal(stage: Stage, db: Awaited<ReturnType<typeof database>>, userId: string) {
  const token = (await cookies()).get(cookieName)?.value
  const match = token?.match(/^(\d{13})\.([a-f0-9]{64})$/)
  if (!match || Number(match[1]) <= Date.now()) return false
  const session = await sessionId(db, userId)
  const proof = session && signature(stage, userId, session, Number(match[1]))
  return !!proof && timingSafeEqual(proof, Buffer.from(match[2], 'hex'))
}

export async function clearWithdrawal() {
  const jar = await cookies()
  jar.delete(cookieName)
}

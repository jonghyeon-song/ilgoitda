'use server'

import {redirect} from 'next/navigation'
import {database} from '@/lib/supabase'
import {session} from '@/lib/session'

const uuidPattern = /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i
const field = (form: FormData, key: string) => String(form.get(key) ?? '').trim()

export async function googleLogin() {
  const origin = process.env.APP_ORIGIN
  if (!origin) redirect('/?error=config')
  const callback = new URL('/auth/callback', origin).href
  const db = await database()
  const {data, error} = await db.auth.signInWithOAuth({provider:'google',options:{redirectTo:callback}})
  if (error || !data.url) redirect('/?error=login')
  redirect(data.url)
}

export async function logout() {
  const db = await database()
  await db.auth.signOut({scope:'local'})
  redirect('/')
}

export async function createProfile(form: FormData) {
  const {db} = await session(false)
  const handle = field(form,'handle').toLowerCase()
  const nickname = field(form,'nickname')
  if (!/^[a-z0-9][a-z0-9-]{1,23}$/.test(handle) || !nickname || nickname.length > 40) redirect('/?error=profile')
  const {error} = await db.rpc('create_mvp_profile',{p_handle:handle,p_nickname:nickname})
  if (error) redirect(error.code === '23505' ? '/?error=handle' : '/?error=profile')
  redirect('/')
}

export async function createBook(form: FormData) {
  const {db} = await session()
  const title = field(form,'title')
  const author = field(form,'author')
  const total = Number(field(form,'total'))
  if (!title || title.length>120 || !author || author.length>120 || !Number.isInteger(total) || total<1 || total>10000) redirect('/books?error=input')
  const {data, error} = await db.rpc('create_mvp_book',{p_title:title,p_author:author,p_total_pages:total})
  if (error || typeof data !== 'string') redirect('/books?error=save')
  redirect('/books/'+data+'?added=1')
}

export type SaveResult = {error: string}

export async function saveReading(bookId: string, _state: SaveResult, form: FormData): Promise<SaveResult> {
  const {db} = await session()
  const requestId = field(form,'request')
  const elapsed = form.get('elapsed')
  const minutes = field(form,'minutes')
  const rawPage = field(form,'page')
  const endPage = rawPage ? Number(rawPage) : null
  const seconds = minutes ? Number(minutes)*60 : Number(elapsed ?? 0)
  const note = field(form,'note')
  if (!uuidPattern.test(bookId) || !uuidPattern.test(requestId) || !Number.isInteger(seconds)
    || seconds<0 || seconds>86400 || (endPage!==null && (!Number.isInteger(endPage)||endPage<0||endPage>10000))
    || (!seconds && endPage===null) || note.length>150) {
    return {error:'독서 시간 또는 읽고 멈춘 쪽을 올바르게 입력해 주세요.'}
  }
  const {error} = await db.rpc('save_mvp_reading',{
    p_book_id:bookId,p_request_id:requestId,p_duration_seconds:seconds,p_end_page:endPage,p_note:note,
  })
  if (error) return {error:error.code==='22023' ? '현재 진도보다 뒤의 쪽 또는 독서 시간을 입력해 주세요.' : '기록을 저장하지 못했어요. 입력을 확인한 뒤 다시 시도해 주세요.'}
  redirect('/books/'+bookId+'?saved='+requestId)
}

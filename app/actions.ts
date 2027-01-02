'use server'

import {redirect} from 'next/navigation'
import {revalidatePath} from 'next/cache'
import {appOrigin, database} from '@/lib/supabase'
import {session} from '@/lib/session'
import {isIsoDate, todayInSeoul} from '@/lib/dates'

const uuidPattern = /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i
const field = (form: FormData, key: string) => String(form.get(key) ?? '').trim()

export async function googleLogin() {
  const origin = appOrigin()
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
  const {db} = await session({requireProfile: false, requireFreshUser: true})
  const handle = field(form,'handle').toLowerCase()
  const nickname = field(form,'nickname')
  if (!/^[a-z0-9][a-z0-9-]{1,23}$/.test(handle) || !nickname || nickname.length > 40) redirect('/?error=profile')
  const {error} = await db.rpc('create_mvp_profile',{p_handle:handle,p_nickname:nickname})
  if (error) redirect(error.code === '23505' ? '/?error=handle' : '/?error=profile')
  revalidatePath('/', 'layout')
  redirect('/')
}

export async function createBook(form: FormData) {
  const {db} = await session({requireFreshUser: true})
  const title = field(form,'title')
  const author = field(form,'author')
  const total = Number(field(form,'total'))
  if (!title || title.length>120 || !author || author.length>120 || !Number.isInteger(total) || total<1 || total>10000) redirect('/books?error=input')
  const {data, error} = await db.rpc('create_mvp_book',{p_title:title,p_author:author,p_total_pages:total})
  if (error || typeof data !== 'string') redirect('/books?error=save')
  revalidatePath('/')
  revalidatePath('/books')
  redirect('/books/'+data+'?added=1')
}

export type SaveResult = {error: string}

export async function setActivityApplause(
  bookId: string, day: string, applauded: boolean, _state: SaveResult,
): Promise<SaveResult> {
  const {db} = await session({requireFreshUser: true})
  const message = '박수를 변경하지 못했어요. 활동을 새로고침하고 다시 시도해 주세요.'
  if (!uuidPattern.test(bookId) || !isIsoDate(day) || typeof applauded !== 'boolean') {
    return {error: message}
  }
  const {error} = await db.rpc('mvp_set_activity_applause', {
    p_book: bookId, p_day: day, p_applaud: applauded,
  })
  if (error) return {error: message}
  revalidatePath('/')
  revalidatePath(`/activity/${bookId}/${day}`)
  return {error: ''}
}

export async function saveReading(bookId: string, _state: SaveResult, form: FormData): Promise<SaveResult> {
  const {db} = await session({requireFreshUser: true})
  const requestId = field(form,'request')
  const elapsed = form.get('elapsed')
  const minutes = field(form,'minutes')
  const rawPage = field(form,'page')
  const endPage = rawPage ? Number(rawPage) : null
  const seconds = minutes ? Number(minutes)*60 : Number(elapsed ?? 0)
  const original = field(form, 'timer') === 'on' ? Number(elapsed) : null
  const note = field(form,'note')
  if (!uuidPattern.test(bookId) || !uuidPattern.test(requestId) || !Number.isInteger(seconds)
    || seconds<0 || seconds>86400 || (endPage!==null && (!Number.isInteger(endPage)||endPage<0||endPage>10000))
    || (!seconds && endPage===null) || note.length>150
    || (original !== null && (!Number.isInteger(original) || original < 0 || original > 86400))) {
    return {error:'독서 시간 또는 읽고 멈춘 쪽을 올바르게 입력해 주세요.'}
  }
  const {error} = await db.rpc('save_mvp_reading',{
    p_book_id:bookId,p_request_id:requestId,p_duration_seconds:seconds,p_end_page:endPage,p_note:note,
    p_original_timer_seconds: original,
  })
  if (error?.message === 'record_deleted') return {error: '이미 삭제한 기록이에요. 새 기록으로 다시 시작해 주세요.'}
  if (error) return {error:error.code==='22023' ? '현재 진도보다 뒤의 쪽 또는 독서 시간을 입력해 주세요.' : '기록을 저장하지 못했어요. 입력을 확인한 뒤 다시 시도해 주세요.'}
  revalidatePath('/')
  revalidatePath('/books')
  redirect('/books/'+bookId+'?saved='+requestId)
}

export async function changeReading(
  bookId: string, recordId: string, version: number, operation: 'edit' | 'delete',
  _state: SaveResult, form: FormData,
): Promise<SaveResult> {
  const {db} = await session({requireFreshUser: true})
  if (!uuidPattern.test(bookId) || !uuidPattern.test(recordId) || !Number.isInteger(version) || version < 0) {
    return {error: '기록을 찾을 수 없어요.'}
  }
  const target = {p_book_id: bookId, p_record_id: recordId, p_version: version}
  let result: {error: {code: string, message: string} | null}
  if (operation === 'edit') {
    const readOn = field(form, 'date')
    const time = [field(form, 'hours'), field(form, 'minutes'), field(form, 'seconds')]
    const [hours, minutes, seconds] = time.map(Number)
    const duration = hours * 3600 + minutes * 60 + seconds
    const page = field(form, 'page')
    const positionOnly = field(form, 'positionOnly') === 'on'
    const note = field(form, 'note')
    if (!isIsoDate(readOn) || readOn > todayInSeoul() || time.some(value => !/^\d*$/.test(value))
      || minutes > 59 || seconds > 59 || duration > 86400 || (page && (!/^\d+$/.test(page) || Number(page) > 10000))
      || (!page && (!duration || positionOnly)) || note.length > 150) {
      return {error: '날짜, 독서 시간과 쪽수를 확인해 주세요.'}
    }
    result = await db.rpc('edit_mvp_reading', {
      ...target, p_read_on: readOn, p_duration_seconds: duration,
      p_end_page: page ? Number(page) : null, p_position_only: positionOnly, p_note: note,
    })
  } else {
    result = await db.rpc('delete_mvp_reading', target)
  }
  const {error} = result
  if (error?.message === 'stale_record') return {error: '이미 수정된 기록이에요. 새로고침한 뒤 다시 시도해 주세요.'}
  if (error?.code === '22023' || error?.code === '22008') return {error: '날짜, 독서 시간과 쪽수를 확인해 주세요.'}
  if (error) return {error: '기록을 변경할 수 없어요. 기록이 남아 있는지 확인해 주세요.'}
  for (const path of ['/', '/books', '/books/'+bookId, '/stats']) revalidatePath(path)
  redirect('/books/'+bookId+'?record='+ (operation === 'edit' ? 'edited' : 'deleted'))
}

export async function setFollow(handle: string, follow: boolean) {
  const {db} = await session({requireFreshUser: true})
  if (!/^[a-z0-9][a-z0-9-]{1,23}$/.test(handle)) redirect('/people')
  const {error} = await db.rpc('mvp_set_follow', {p_handle: handle, p_follow: follow})
  revalidatePath('/')
  revalidatePath('/people')
  redirect('/people/' + handle + (error ? '?error=follow' : ''))
}

export async function setBookAudience(bookId: string, form: FormData) {
  const {db} = await session({requireFreshUser: true})
  if (!uuidPattern.test(bookId)) redirect('/books')
  const {error} = await db.rpc('mvp_set_book_audience', {
    p_book: bookId, p_public: field(form, 'audience') === 'shared',
  })
  revalidatePath('/')
  redirect('/books/' + bookId + '?sharing=' + (error ? 'error' : 'saved'))
}

export async function setActivityShare(bookId: string, recordId: string, form: FormData) {
  const {db} = await session({requireFreshUser: true})
  if (!uuidPattern.test(bookId) || !uuidPattern.test(recordId)) redirect('/books')
  const {error} = await db.rpc('mvp_set_activity_share', {
    p_book: bookId, p_record: recordId, p_audience: field(form, 'audience'),
    p_in_feed: field(form, 'feed') === 'on',
  })
  revalidatePath('/')
  redirect('/books/' + bookId + '/records/' + recordId + '?sharing=' + (error ? 'error' : 'saved'))
}

export async function changePrivateNote(
  bookId: string, noteId: string | null, operation: 'save' | 'delete',
  _state: SaveResult, form: FormData,
): Promise<SaveResult> {
  const {db} = await session({requireFreshUser: true})
  if (!uuidPattern.test(bookId) || (noteId !== null && !uuidPattern.test(noteId))) {
    return {error: '노트를 찾을 수 없어요.'}
  }
  const notes = db.from('reading_notes')
  if (operation === 'delete') {
    if (!noteId) return {error: '노트를 찾을 수 없어요.'}
    const {data, error} = await notes.delete().eq('book_id', bookId).eq('id', noteId).select('id').maybeSingle()
    if (error || !data) return {error: '노트를 삭제하지 못했어요.'}
  } else {
    const body = field(form, 'body')
    if (!body || body.length > 10000) return {error: '내용을 1~10,000자로 입력해 주세요.'}
    const query = noteId
      ? notes.update({body}).eq('book_id', bookId).eq('id', noteId)
      : notes.insert({book_id: bookId, body})
    const {data, error} = await query.select('id').maybeSingle()
    if (error || !data) return {error: '노트를 저장하지 못했어요.'}
  }
  const path = '/books/' + bookId
  revalidatePath(path)
  if (noteId) revalidatePath(path + '/notes/' + noteId)
  redirect(path + '?note=' + (operation === 'delete' ? 'deleted' : 'saved') + '#notes')
}

export async function setShelfStatus(bookId: string, form: FormData) {
  const {db} = await session({requireFreshUser: true})
  if (!uuidPattern.test(bookId)) redirect('/books')
  const status = field(form, 'status')
  if (status !== 'auto' && status !== 'paused' && status !== 'stopped') redirect('/books/' + bookId + '?shelf=error')
  const {error} = await db.rpc('mvp_set_shelf_status', {
    p_book: bookId, p_override: status === 'auto' ? null : status,
  })
  revalidatePath('/books')
  redirect('/books/' + bookId + '?shelf=' + (error ? 'error' : 'saved'))
}

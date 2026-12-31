'use server'

import {revalidatePath} from 'next/cache'
import {redirect} from 'next/navigation'
import {isIsoDate} from '@/lib/dates'
import {optionalSession, session} from '@/lib/session'

export async function checkReminder(timerRunning: boolean) {
  const viewer = await optionalSession()
  if (!viewer?.allowed || !viewer.profile) return null
  const {data, error} = await viewer.db.rpc('mvp_check_reminder', {p_timer_running: timerRunning === true})
  return error || typeof data !== 'number' ? null : data
}

export async function saveReminderSettings(form: FormData) {
  const {db} = await session({requireFreshUser: true})
  const enabled = form.get('enabled') === 'on'
  const weekdays = [...new Set(form.getAll('weekdays').map(Number))]
  const time = String(form.get('time') ?? '')
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time) ||
    weekdays.some(day => !Number.isInteger(day) || day < 1 || day > 7) ||
    (enabled && !weekdays.length)) redirect('/notifications/settings?error=input')
  const {error} = await db.rpc('mvp_save_reminder_settings', {
    p_enabled: enabled, p_weekdays: weekdays, p_time: time,
  })
  revalidatePath('/notifications/settings')
  redirect('/notifications/settings?' + (error ? 'error=save' : 'saved=1'))
}

export async function readReminder(day: string | null, open = false, page = 1) {
  const {db} = await session({requireFreshUser: true})
  if ((day !== null && !isIsoDate(day)) || (open && day === null)) redirect('/notifications')
  const {data, error} = await db.rpc('mvp_read_reminders', {p_day: day})
  if (error || (day !== null && data !== true)) redirect('/notifications?error=read')
  revalidatePath('/notifications')
  if (open) {
    const {data: books} = await db.rpc('mvp_shelf').eq('shelf_status', 'reading').limit(1)
    const book = books?.[0]
    redirect(book ? '/books/' + book.id + '#reading-timer' : '/books')
  }
  redirect('/notifications?page=' + page)
}

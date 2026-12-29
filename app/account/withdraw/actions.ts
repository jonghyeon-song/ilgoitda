'use server'

import {redirect} from 'next/navigation'
import {session} from '@/lib/session'
import {appOrigin} from '@/lib/supabase'
import {clearWithdrawal, hasWithdrawal, setWithdrawal, withdrawalAdmin, withdrawalAuth} from '@/lib/withdrawal'

const path = '/account/withdraw'

export async function startWithdrawal() {
  const {db, userId} = await session({requireFreshUser: true})
  await clearWithdrawal()
  const origin = appOrigin()
  if (!origin || !withdrawalAdmin()) redirect(path + '?error=config')
  const auth = await withdrawalAuth()
  const {data, error} = await auth.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: new URL('/auth/withdraw-callback', origin).href,
      queryParams: {prompt: 'select_account'},
    },
  })
  if (error || !data.url || !await setWithdrawal('pending', db, userId)) redirect(path + '?error=auth')
  redirect(data.url)
}

export async function cancelWithdrawal() {
  await clearWithdrawal()
  redirect('/')
}

export async function confirmWithdrawal(form: FormData) {
  const {db, userId} = await session({requireFreshUser: true})
  if (!await hasWithdrawal('confirmed', db, userId)) redirect(path + '?error=expired')
  if (form.get('confirm') !== 'yes') redirect(path + '?error=confirm')
  const admin = withdrawalAdmin()
  if (!admin) redirect(path + '?error=config')
  const {error} = await admin.auth.admin.deleteUser(userId, false)
  if (error) redirect(path + '?error=delete')
  await clearWithdrawal()
  await db.auth.signOut({scope: 'local'})
  redirect(path + '/complete')
}

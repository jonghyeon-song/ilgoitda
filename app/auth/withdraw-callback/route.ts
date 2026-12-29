import {NextResponse} from 'next/server'
import {appOrigin} from '@/lib/supabase'
import {session} from '@/lib/session'
import {clearWithdrawal, hasWithdrawal, setWithdrawal, withdrawalAuth} from '@/lib/withdrawal'

export async function GET(request: Request) {
  const incoming = new URL(request.url)
  const origin = appOrigin() ?? incoming.origin
  const back = (query = '') => NextResponse.redirect(new URL('/account/withdraw' + query, origin))
  const {db, userId} = await session({requireFreshUser: true})
  if (!await hasWithdrawal('pending', db, userId)) return back('?error=expired')
  await clearWithdrawal()
  const code = incoming.searchParams.get('code')
  if (!code) return back('?error=auth')

  // Keep the Google reauthentication session separate from the signed-in app session.
  const auth = await withdrawalAuth()
  const {data, error} = await auth.auth.exchangeCodeForSession(code)
  if (error) return back('?error=auth')
  await auth.auth.signOut({scope: 'local'})
  if (data.user?.id !== userId) return back('?error=account')
  if (!await setWithdrawal('confirmed', db, userId)) return back('?error=expired')
  return back()
}

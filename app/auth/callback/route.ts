import {NextResponse} from 'next/server'
import {config, database} from '@/lib/supabase'

export async function GET(request: Request) {
  const incoming = new URL(request.url)
  const origin = process.env.APP_ORIGIN ?? incoming.origin
  const failure = new URL('/?error=login', origin)
  if(incoming.searchParams.get('error')==='access_denied') return NextResponse.redirect(new URL('/',origin))
  const code = incoming.searchParams.get('code')
  if (!code || !config()) return NextResponse.redirect(failure)
  const db = await database()
  const {error} = await db.auth.exchangeCodeForSession(code)
  if (error) return NextResponse.redirect(failure)
  return NextResponse.redirect(new URL('/',origin))
}

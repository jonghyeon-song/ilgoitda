import {createServerClient} from '@supabase/ssr'
import {cookies} from 'next/headers'

export function config() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  return url && key ? {url, key} : null
}

export async function database(cookieName?: string) {
  const settings = config()
  if (!settings) throw new Error('Supabase project is not configured')
  const jar = await cookies()
  return createServerClient(settings.url, settings.key, {
    cookieOptions: cookieName ? {name: cookieName, httpOnly: true} : undefined,
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (values) => {
        try {
          for (const {name, value, options} of values) jar.set(name, value, options)
        } catch {
          // The proxy refreshes cookies before Server Components read them.
        }
      },
    },
  })
}

export function appOrigin() {
  if (process.env.VERCEL_ENV === 'preview' && process.env.VERCEL_BRANCH_URL) {
    return 'https://' + process.env.VERCEL_BRANCH_URL
  }
  return process.env.APP_ORIGIN
}

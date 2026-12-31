'use client'

import Link from 'next/link'
import {usePathname, useRouter} from 'next/navigation'
import {useEffect, useState} from 'react'
import {isReadingTimerRunning} from '@/lib/reading-timer-storage'
import {checkReminder} from './actions'

export function NotificationLink({userId, initialUnread}: {userId: string, initialUnread: number}) {
  const [count, setCount] = useState(initialUnread)
  const pathname = usePathname()
  const router = useRouter()

  useEffect(() => setCount(initialUnread), [initialUnread])

  useEffect(() => {
    let disposed = false
    let pending = false
    let lastCount = initialUnread
    let inboxLoaded = false
    async function check() {
      if (pending || document.visibilityState !== 'visible') return
      pending = true
      try {
        const unread = await checkReminder(isReadingTimerRunning(userId))
        if (disposed || unread === null) return
        setCount(unread)
        if (pathname === '/notifications' && (!inboxLoaded || unread !== lastCount)) {
          inboxLoaded = true
          router.refresh()
        }
        lastCount = unread
      } catch {
        // The next foreground check can retry temporary network failures.
      } finally {
        pending = false
      }
    }
    void check()
    const interval = window.setInterval(check, 60_000)
    document.addEventListener('visibilitychange', check)
    return () => {
      disposed = true
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', check)
    }
  }, [userId, pathname, router, initialUnread])

  return <Link className="soft notification-link" href="/notifications"
    aria-label={count ? '알림함, 읽지 않은 알림 ' + count + '건' : '알림함'}
    aria-current={pathname === '/notifications' ? 'page' : undefined}>
    <span>알림</span>{count > 0 && <span className="notification-count" aria-hidden="true">{count > 99 ? '99+' : count}</span>}
  </Link>
}

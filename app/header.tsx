import Link from 'next/link'
import {optionalSession} from '@/lib/session'
import {logout} from './actions'
import {NotificationLink} from './notifications/notification-link'
import {MainNavigation} from './main-navigation'

export function HeaderBar({nickname, userId, unread = 0}: {nickname?: string, userId?: string, unread?: number}) {
  return <header className="header">
    <div className="header-inner">
      <Link href="/" aria-label="읽고잇다 홈"><img src="/logo.svg" alt="읽고잇다" width="134" height="32"/></Link>
      {nickname && <>
        <MainNavigation/>
        <div className="account">
          {userId && <NotificationLink key={userId} userId={userId} initialUnread={unread}/>}
          <details className="profile-menu"><summary>{nickname}</summary>
            <div><Link className="soft" href="/account/withdraw">계정 탈퇴</Link>
          <form action={logout}><button className="soft">로그아웃</button></form></div>
          </details>
        </div>
      </>}
    </div>
  </header>
}

export async function Header() {
  const viewer = await optionalSession().catch(() => null)
  if (!viewer?.allowed || !viewer.profile) return <HeaderBar/>
  const {data} = await viewer.db.rpc('mvp_notification_unread')
  return <HeaderBar nickname={viewer.profile.nickname} userId={viewer.userId} unread={Number(data ?? 0)}/>
}

import Link from 'next/link'
import {optionalSession} from '@/lib/session'
import {logout} from './actions'
import {MainNavigation} from './main-navigation'

export function HeaderBar({nickname}: {nickname?: string}) {
  return <header className="header">
    <div className="header-inner">
      <Link href="/" aria-label="읽고잇다 홈"><img src="/logo.svg" alt="읽고잇다" width="134" height="32"/></Link>
      {nickname && <>
        <MainNavigation/>
        <div className="account">
          <span>{nickname}</span>
          <Link className="soft" href="/account/withdraw">계정 탈퇴</Link>
          <form action={logout}><button className="soft">로그아웃</button></form>
        </div>
      </>}
    </div>
  </header>
}

export async function Header() {
  const viewer = await optionalSession().catch(() => null)
  return <HeaderBar nickname={viewer?.allowed ? viewer.profile?.nickname : undefined}/>
}

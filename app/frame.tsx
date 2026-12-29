import Link from 'next/link'
import {logout} from './actions'

const destinations = [['/','홈'],['/people','사람 찾기'],['/books','내 서재'],['/stats','독서 통계']] as const

export function Frame({children,nickname,active}: {children:React.ReactNode,nickname?:string,active?:string}) {
  return <>
    <header className="header"><div className="header-inner">
      <Link href="/" aria-label="읽고잇다 홈"><img src="/logo.svg" alt="읽고잇다" width="134" height="32"/></Link>
      {nickname && <nav aria-label="주 메뉴">{destinations.map(([href,label])=><Link key={href} href={href} aria-current={active===href?'page':undefined}>{label}</Link>)}</nav>}
      {nickname && <div className="account"><span>{nickname}</span><form action={logout}><button className="soft">로그아웃</button></form></div>}
    </div></header>
    <main className="main">{children}</main>
  </>
}

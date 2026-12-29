'use client'

import Link from 'next/link'
import {usePathname} from 'next/navigation'

const destinations = [['/', '홈'], ['/people', '사람 찾기'], ['/books', '내 서재'], ['/stats', '독서 통계']] as const

export function MainNavigation() {
  const pathname = usePathname()
  const section = pathname.startsWith('/activity/') ? '/' : '/' + pathname.split('/')[1]

  return <nav aria-label="주 메뉴">
    {destinations.map(([href, label]) => <Link
      key={href}
      href={href}
      aria-current={section === href ? 'page' : undefined}
    >{label}</Link>)}
  </nav>
}

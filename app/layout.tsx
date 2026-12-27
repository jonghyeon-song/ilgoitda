import type {Metadata} from 'next'
import './style.css'

export const dynamic='force-dynamic'

export const metadata: Metadata = {
  title:'읽고잇다 · 독서 기록',
  description:'서재에 책을 담고 독서 기록을 남겨요.',
}

export default function Layout({children}: Readonly<{children:React.ReactNode}>) {
  return <html lang="ko"><body>{children}</body></html>
}

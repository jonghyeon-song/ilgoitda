import Link from 'next/link'
import {notFound} from 'next/navigation'
import {Frame} from '@/app/frame'
import {duration, isIsoDate} from '@/lib/dates'
import {session} from '@/lib/session'

type SharedRecord = {
  title: string, author: string, handle: string, nickname: string, seconds: number,
  pages: number, end_page: number | null, total_pages: number, note: string,
  completed: boolean, record_id: string,
}

export default async function Activity({params, searchParams}: {
  params: Promise<{bookId: string, day: string}>, searchParams: Promise<{feed?: string}>,
}) {
  const {bookId, day} = await params
  const {feed} = await searchParams
  if (!/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(bookId) || !isIsoDate(day)) notFound()
  const viewer = await session()
  const {data, error} = await viewer.db.rpc('mvp_activity_detail', {
    p_book: bookId, p_day: day, p_feed: feed === '1',
  })
  if (error) throw new Error('활동을 불러오지 못했어요.')
  const records = (data ?? []) as SharedRecord[]
  const latest = records[0]
  if (!latest) notFound()
  return <Frame nickname={viewer.profile?.nickname} active="/">
    <Link className="back" href="/">‹ 홈</Link>
    <section className="card">
      <h1>{latest.title}</h1><p>{latest.author} · {day} · {latest.nickname}</p>
      <h2>공개 독서 활동</h2>
      <ul className="book-list">
        {records.map(record => <li key={record.record_id}>
          <p>{duration(record.seconds)} · {record.pages}쪽{record.completed && ' · 완독'}</p>
          {record.end_page !== null && <p>{record.end_page} / {record.total_pages}쪽</p>}
          {record.note && <p>{record.note}</p>}
        </li>)}
      </ul>
    </section>
  </Frame>
}

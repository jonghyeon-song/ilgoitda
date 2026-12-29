import Link from 'next/link'
import {notFound} from 'next/navigation'
import {Frame} from '@/app/frame'
import {changeReading} from '@/app/actions'
import {session} from '@/lib/session'
import {duration, todayInSeoul} from '@/lib/dates'
import {RecordForm} from './record-form'

const uuid = /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i

export default async function ReadingRecord({
  params,
}: {params: Promise<{id: string, recordId: string}>}) {
  const {id, recordId} = await params
  const viewer = await session()
  if (!uuid.test(id) || !uuid.test(recordId)) notFound()

  const {data: book, error: bookError} = await viewer.db.from('books')
    .select('title,total_pages').eq('id', id).maybeSingle()
  if (bookError) throw new Error('책을 불러오지 못했어요.')
  if (!book) notFound()
  const {data: record, error} = await viewer.db.from('reading_records')
    .select('read_on,duration_seconds,reported_page,position_only,note,original_timer_seconds,edit_version')
    .eq('id', recordId).eq('book_id', id).maybeSingle()
  if (error) throw new Error('독서 기록을 불러오지 못했어요.')
  if (!record) notFound()

  const bookUrl = '/books/' + id
  return <Frame nickname={viewer.profile?.nickname} active="/books">
    <Link className="back" href={bookUrl}>‹ 책 상세로 돌아가기</Link>
    <h1>기록 수정</h1>
    <p>{book.title}</p>
    <section className="card narrow">
      <p>{record.original_timer_seconds === null
        ? '저장된 타이머 원측정값 없음'
        : '타이머 원측정값 ' + duration(record.original_timer_seconds)}</p>
      <RecordForm
        record={record}
        totalPages={book.total_pages}
        today={todayInSeoul()}
        bookUrl={bookUrl}
        edit={changeReading.bind(null, id, recordId, record.edit_version, 'edit')}
        remove={changeReading.bind(null, id, recordId, record.edit_version, 'delete')}
      />
    </section>
  </Frame>
}

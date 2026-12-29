import Link from 'next/link'
import {notFound} from 'next/navigation'
import {Frame} from '@/app/frame'
import {changeReading, setActivityShare} from '@/app/actions'
import {session} from '@/lib/session'
import {duration, todayInSeoul} from '@/lib/dates'
import {RecordForm} from './record-form'

const uuid = /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i

export default async function ReadingRecord({
  params,
  searchParams,
}: {params: Promise<{id: string, recordId: string}>, searchParams: Promise<{sharing?: string}>}) {
  const {id, recordId} = await params
  const {sharing} = await searchParams
  const viewer = await session()
  if (!uuid.test(id) || !uuid.test(recordId)) notFound()

  const {data: book, error: bookError} = await viewer.db.from('books')
    .select('title,total_pages,activity_public').eq('id', id).maybeSingle()
  if (bookError) throw new Error('책을 불러오지 못했어요.')
  if (!book) notFound()
  const {data: record, error} = await viewer.db.from('reading_records')
    .select('read_on,duration_seconds,reported_page,position_only,note,original_timer_seconds,edit_version')
    .eq('id', recordId).eq('book_id', id).maybeSingle()
  if (error) throw new Error('독서 기록을 불러오지 못했어요.')
  if (!record) notFound()
  const {data: shares, error: shareError} = await viewer.db.rpc('mvp_activity_share', {p_record: recordId})
  if (shareError) throw new Error('기록 공개 설정을 불러오지 못했어요.')
  const share = shares?.[0]

  const bookUrl = '/books/' + id
  return <Frame nickname={viewer.profile?.nickname} active="/books">
    <Link className="back" href={bookUrl}>‹ 책 상세로 돌아가기</Link>
    <h1>기록 수정</h1>
    <p>{book.title}</p>
    <section className="card narrow">
      {share?.audience !== 'private' && <p>공유 중인 활동이에요. 감상을 수정하면 공유 화면에도 반영돼요.</p>}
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
    <section className="card narrow">
      <h2>활동 공개 설정</h2>
      {sharing && <p role="status" className={sharing === 'saved' ? 'notice' : 'error'}>
        {sharing === 'saved' ? '활동 공개 설정을 저장했어요.' : '활동 공개 설정을 저장하지 못했어요.'}
      </p>}
      {book.activity_public ? <>
        <p>공유한 활동에는 책 제목과 기록한 시간, 쪽수, 한 줄 감상이 표시돼요.</p>
        <form action={setActivityShare.bind(null, id, recordId)}>
          <label>공개 범위<select name="audience" defaultValue={share?.audience ?? 'private'}>
            <option value="private">나만 보기</option><option value="friends">맞팔 친구</option><option value="members">초대 회원 전체</option>
          </select></label>
          <label className="record-check"><input type="checkbox" name="feed" defaultChecked={share?.in_feed}/> 홈 피드에 게시</label>
          <button className="secondary">활동 공개 설정 저장</button>
        </form>
        {share?.audience && share.audience !== 'private' && <p>
          <Link prefetch={false} href={`/activity/${id}/${record.read_on}`}>공유 활동 열기 〉</Link>
        </p>}
      </> : <p><Link href={bookUrl}>책 상세</Link>에서 기록별 공유를 허용할 수 있어요.</p>}
    </section>
  </Frame>
}

import {randomUUID} from 'node:crypto'
import Link from 'next/link'
import {notFound} from 'next/navigation'
import {Frame} from '../../frame'
import {saveReading} from '../../actions'
import {ReadingForm} from './reading-form'
import {session} from '@/lib/session'
import {duration} from '@/lib/dates'

export default async function Book({params,searchParams}: {params:Promise<{id:string}>,searchParams:Promise<{added?:string,saved?:string}>}) {
  const {id}=await params
  const {added,saved}=await searchParams
  const viewer=await session()
  if(!/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i.test(id))notFound()
  const {data:book,error}=await viewer.db.from('books').select('id,title,author,total_pages,current_page').eq('id',id).maybeSingle()
  if(error)throw new Error('책을 불러오지 못했어요.')
  if(!book)notFound()
  const {data:logs,error:logsError}=await viewer.db.from('reading_records').select('id,read_on,duration_seconds,pages_read,note').eq('book_id',id).order('created_at',{ascending:false}).limit(10)
  if(logsError)throw new Error('독서 기록을 불러오지 못했어요.')
  return <Frame nickname={viewer.profile?.nickname} active="/books"><Link className="back" href="/books">‹ 내 서재</Link><h1>{book.title}</h1><p>{book.author} · {book.current_page} / {book.total_pages}쪽</p>
    {added&&<p className="notice" role="status">서재에 책을 담았어요.</p>}
    {saved&&<p className="notice" role="status">독서 기록을 저장했어요. <Link href="/stats">개인 통계 보기 〉</Link></p>}
    <div className="columns"><ReadingForm userId={viewer.user.id} bookId={id} page={book.current_page} total={book.total_pages} request={randomUUID()} saved={saved} action={saveReading.bind(null,id)}/></div>
    <section className="card"><h2>최근 독서 기록</h2>{logs?.length?<ul className="book-list">{logs.map(log=><li key={log.id}><b>{log.read_on}</b><p>{duration(log.duration_seconds)} · {log.pages_read}쪽</p>{log.note&&<p>{log.note}</p>}</li>)}</ul>:<p>아직 기록이 없어요.</p>}</section>
  </Frame>
}

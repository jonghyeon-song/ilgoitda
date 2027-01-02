import {randomUUID} from 'node:crypto'
import Link from 'next/link'
import {notFound} from 'next/navigation'
import {changePrivateNote, saveReading, setBookAudience, setShelfStatus} from '../../actions'
import {NoteForm} from './notes/note-form'
import {ReadingForm} from './reading-form'
import {session} from '@/lib/session'
import {duration} from '@/lib/dates'

export default async function Book({params,searchParams}: {
  params:Promise<{id:string}>,
  searchParams:Promise<{added?:string,saved?:string,record?:string,history?:string,sharing?:string,note?:string,notesPage?:string,shelfReturn?:string,shelf?:string}>,
}) {
  const {id}=await params
  const {shelfReturn,added,saved,record,history,sharing,note,notesPage,shelf}= await searchParams
  const pageSize = 10
  const requestedPage = Number(history)
  const historyPage = Number.isSafeInteger(requestedPage) && requestedPage > 0 && requestedPage <= 10000000
    ? requestedPage : 1
  const offset = (historyPage - 1) * pageSize
  const historyLink = (page: number) => '/books/' + id + '?history=' + page + '#history'
  const viewer=await session()
  if(!/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i.test(id))notFound()
  const {data:book,error}=await viewer.db.from('books').select('id,title,author,total_pages,current_page,activity_public,shelf_override').eq('id',id).maybeSingle()
  if(error)throw new Error('책을 불러오지 못했어요.')
  if(!book)notFound()
  const {data:logs,error:logsError}=await viewer.db.from('reading_records')
    .select('id,read_on,duration_seconds,pages_read,note,position_only')
    .eq('book_id',id).order('read_on',{ascending:false}).order('created_at',{ascending:false})
    .order('id',{ascending:false}).range(offset, offset + pageSize)
  if(logsError)throw new Error('독서 기록을 불러오지 못했어요.')
  const requestedNotesPage = Number(notesPage)
  const notePage = Number.isSafeInteger(requestedNotesPage) && requestedNotesPage > 0 && requestedNotesPage <= 10000000
    ? requestedNotesPage : 1
  const noteOffset = (notePage - 1) * pageSize
  const preview = (body: string) => {
    const characters = Array.from(body)
    return characters.slice(0, 80).join('') + (characters.length > 80 ? '…' : '')
  }
  const noteLink = (page: number) => '/books/' + id + '?notesPage=' + page + '#notes'
  const {data: notes, error: notesError} = await viewer.db.from('reading_notes').select('id,body')
    .eq('book_id', id).order('created_at', {ascending: false}).order('id', {ascending: false})
    .range(noteOffset, noteOffset + pageSize)
  return <><Link className="back" href={shelfReturn ? "/books?" + new URLSearchParams(shelfReturn) : "/books"} scroll={!shelfReturn}>‹ 내 서재</Link><h1>{book.title}</h1><p>{book.author}</p>
    <div className="reading-progress">
      <progress max={book.total_pages} value={book.current_page} aria-label="독서 진도"/>
      <span>{book.current_page} / {book.total_pages}쪽</span>
    </div>
    <p>독서 활동 {book.activity_public ? '기록별 공유 허용' : '비공개'}</p>
    {added&&<p className="notice" role="status">서재에 책을 담았어요.</p>}
    {saved&&<p className="notice" role="status">독서 기록을 저장했어요. <Link href="/stats">개인 통계 보기 〉</Link></p>}
    {(record==='edited'||record==='deleted')&&<p className="notice" role="status">
      {record==='edited'?'독서 기록을 수정했어요.':'독서 기록을 삭제했어요.'} <Link href="/stats">개인 통계 보기 〉</Link>
    </p>}
    <div className="columns reading-workspace"><ReadingForm userId={viewer.userId} bookId={id} page={book.current_page} total={book.total_pages} request={randomUUID()} saved={saved} action={saveReading.bind(null,id)}/></div>
    {book.current_page < book.total_pages && <section className="card">
      <form action={setShelfStatus.bind(null, id)}>
        <label>서재 상태<select name="status" defaultValue={book.shelf_override ?? 'auto'}>
          <option value="auto">독서 기록에 따라 표시</option>
          <option value="paused">잠시 멈춤</option>
          <option value="stopped">중단</option>
        </select></label>
        <button className="secondary">서재 상태 저장</button>
      </form>
      {shelf === 'saved' && <p className="notice" role="status">서재 상태를 저장했어요.</p>}
      {shelf === 'error' && <p className="error" role="alert">서재 상태를 저장하지 못했어요.</p>}
    </section>}

    <section className="card"><h2>책 활동 공개 설정</h2>
      <p>책을 비공개로 바꾸면 이 책에서 공유한 활동도 나만 보기로 바뀌어요.</p>
      {sharing && <p role="status" className={sharing==='saved'?'notice':'error'}>
        {sharing==='saved'?'책 활동 공개 설정을 저장했어요.':'책 활동 공개 설정을 저장하지 못했어요.'}
      </p>}
      <form action={setBookAudience.bind(null, id)}>
        <label>책 활동 공유<select name="audience" defaultValue={book.activity_public ? 'shared' : 'private'}>
          <option value="private">비공개</option><option value="shared">기록별 공유 허용</option>
        </select></label>
        <button className="secondary">책 공개 설정 저장</button>
      </form>
    </section>
    <section className="card" id="notes"><h2>비공개 독서 노트</h2>
      <p>책이나 활동을 공유해도 노트는 나만 볼 수 있어요.</p>
      {(note === 'saved' || note === 'deleted') && <p className="notice" role="status">
        {note === 'saved' ? '노트를 저장했어요.' : '노트를 삭제했어요.'}
      </p>}
      {notesError ? <p className="error" role="alert">노트를 불러오지 못했어요.</p> : <>
        <NoteForm key={notes?.[0]?.id ?? notePage} save={changePrivateNote.bind(null, id, null, 'save')}/>
        {notes?.length ? <ul className="book-list">{notes.slice(0, pageSize).map(item => <li className="note-preview" key={item.id}>
          <Link href={'/books/' + id + '/notes/' + item.id}>
            {preview(item.body)}
          </Link>
        </li>)}</ul> : <p>이 페이지에는 노트가 없어요.</p>}
        {(notePage > 1 || (notes?.length ?? 0) > pageSize) && <nav aria-label="독서 노트 페이지">
          {notePage > 1 && <Link href={noteLink(notePage - 1)}>이전 노트</Link>}
          {(notes?.length ?? 0) > pageSize && <Link href={noteLink(notePage + 1)}>다음 노트</Link>}
        </nav>}
      </>}
    </section>
    <section className="card" id="history"><h2>독서 기록</h2>
      {logs?.length ? <ul className="book-list">{logs.slice(0, pageSize).map(log=><li key={log.id}>
        <b>{log.read_on}</b><p>{duration(log.duration_seconds)} · {log.position_only ? '위치 정정' : log.pages_read+'쪽'}</p>
        {log.note&&<p>{log.note}</p>}
        <Link href={'/books/'+id+'/records/'+log.id}>기록 수정·삭제 〉</Link>
      </li>)}</ul> : <p>이 페이지에는 기록이 없어요.</p>}
      {(historyPage > 1 || (logs?.length ?? 0) > pageSize) && <nav aria-label="독서 기록 페이지">
        {historyPage > 1 && <Link href={historyLink(historyPage - 1)}>이전 기록</Link>}
        {(logs?.length ?? 0) > pageSize && <Link href={historyLink(historyPage + 1)}>다음 기록</Link>}
      </nav>}
    </section>
  </>
}

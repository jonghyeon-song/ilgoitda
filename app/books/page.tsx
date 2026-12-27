import Link from 'next/link'
import {Frame} from '../frame'
import {createBook} from '../actions'
import {session} from '@/lib/session'

export default async function Books({searchParams}: {searchParams:Promise<{error?:string}>}) {
  const viewer=await session()
  const {error}=await searchParams
  const {data:books,error:loadError}=await viewer.db.from('books').select('id,title,author,total_pages,current_page').order('created_at',{ascending:false})
  if(loadError)throw new Error('서재를 불러오지 못했어요.')
  return <Frame nickname={viewer.profile?.nickname} active="/books"><h1>내 서재</h1><div className="columns">
    <section className="card"><h2>담은 책</h2>{books?.length ? <ul className="book-list">{books.map(book=><li key={book.id}>
      <Link href={'/books/'+book.id}>{book.title} 〉</Link><p>{book.author} · {book.current_page} / {book.total_pages}쪽</p>
    </li>)}</ul>:<p>아직 서재에 담은 책이 없어요.</p>}</section>
    <section id="add" className="card"><h2>책 직접 등록</h2><form action={createBook}>
      <label>책 제목<input name="title" required maxLength={120}/></label>
      <label>저자<input name="author" required maxLength={120}/></label>
      <label>전체 쪽수<input name="total" required type="number" inputMode="numeric" min={1} max={10000}/></label>
      {error&&<p role="alert" className="error">책 정보를 저장하지 못했어요. 입력 내용을 확인해 주세요.</p>}
      <button className="primary">서재에 담기</button>
    </form></section></div>
  </Frame>
}

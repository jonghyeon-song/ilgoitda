import Link from 'next/link'
import {createBook} from '../actions'
import {duration} from '@/lib/dates'
import {session} from '@/lib/session'

const filters = {
  all: '전체', reading: '읽는 중', wanted: '읽고 싶음', completed: '완독', paused: '잠시 멈춤', stopped: '중단',
}
type Filter = keyof typeof filters
type ShelfBook = {
  id: string, title: string, author: string, current_page: number, total_pages: number,
  shelf_status: Exclude<Filter, 'all'>, last_read_on: string | null, seconds: number,
  completed_on: string | null, created_at: string,
}

export default async function Books({searchParams}: {
  searchParams: Promise<{error?: string, status?: string, q?: string, sort?: string}>
}) {
  const {db} = await session()
  const {error, status, q, sort} = await searchParams
  const filter = status && Object.hasOwn(filters, status) ? status as Filter : 'all'
  const query = typeof q === 'string' ? q.trim().slice(0, 120) : ''
  const order = sort === 'title' || sort === 'added' || (sort === 'completed' && filter === 'completed') ? sort : 'recent'
  const {data, error: loadError} = await db.rpc('mvp_shelf')
  if (loadError) throw new Error('서재를 불러오지 못했어요.')
  const shelf = (data ?? []) as ShelfBook[]
  const keyword = query.toLocaleLowerCase('ko')
  const books = shelf.filter(book =>
    (filter === 'all' || book.shelf_status === filter) &&
    (book.title.toLocaleLowerCase('ko').includes(keyword) || book.author.toLocaleLowerCase('ko').includes(keyword)),
  )
  if (order === 'title') books.sort((a,b) => a.title.localeCompare(b.title, 'ko'))
  if (order === 'added') books.sort((a,b) => b.created_at.localeCompare(a.created_at))
  if (order === 'completed') books.sort((a,b) => (b.completed_on ?? '').localeCompare(a.completed_on ?? ''))
  const filterUrl = (key: Filter) => '/books?' + new URLSearchParams({
    status: key, q: query, sort: order === 'completed' && key !== 'completed' ? 'recent' : order,
  })

  return <>
    <h1>내 서재</h1>
    <section className="card">
      <nav className="shelf-filters" aria-label="서재 상태">
        {(Object.entries(filters) as [Filter,string][]).map(([key,label]) =>
          <Link key={key} href={filterUrl(key)} aria-current={filter === key ? 'page' : undefined}>{label}</Link>)}
      </nav>
      <form className="shelf-search" action="/books">
        <input type="hidden" name="status" value={filter}/>
        <label>제목 또는 저자<input type="search" name="q" defaultValue={query} maxLength={120}/></label>
        <label>정렬<select name="sort" defaultValue={order} key={filter + order}>
          <option value="recent">최근 독서순</option><option value="added">최근 등록순</option>
          <option value="title">가나다순</option>
          {filter === 'completed' && <option value="completed">완독 날짜순</option>}
        </select></label>
        <button className="secondary">적용</button>
      </form>
      {books.length ? <ul className="shelf-grid">{books.map(book => <li key={book.id}>
        <Link href={'/books/'+book.id}>{book.title}</Link>
        <p>{book.author}</p>
        <p>{filters[book.shelf_status]} · {book.current_page} / {book.total_pages}쪽</p>
        <progress max={book.total_pages} value={book.current_page} aria-label={book.title + ' 진도'}/>
        <p>{book.last_read_on ? '최근 독서 ' + book.last_read_on : '독서 기록 없음'} · {duration(Number(book.seconds))}</p>
        {book.completed_on && <p>완독 {book.completed_on}</p>}
      </li>)}</ul> : <p>{shelf.length ? '선택한 조건에 맞는 책이 없어요.' : '아직 서재에 담은 책이 없어요.'}</p>}
    </section>
    <section id="add" className="card"><h2>책 직접 등록</h2><form action={createBook}>
      <label>책 제목<input name="title" required maxLength={120}/></label>
      <label>저자<input name="author" required maxLength={120}/></label>
      <label>전체 쪽수<input name="total" required type="number" inputMode="numeric" min={1} max={10000}/></label>
      {error && <p role="alert" className="error">책 정보를 저장하지 못했어요. 입력 내용을 확인해 주세요.</p>}
      <button className="primary">서재에 담기</button>
    </form></section>
  </>
}

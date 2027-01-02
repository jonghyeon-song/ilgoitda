import {ShelfRow, ShelfPosition} from './shelf-navigation'
import Link from 'next/link'
import Form from 'next/form'
import {ShelfSearchInput} from './shelf-search-input'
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
  searchParams: Promise<{error?: string, status?: string, q?: string, sort?: string, restore?: string}>
}) {
  const {db} = await session()
  const {error, status, q, sort, restore} = await searchParams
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

  const resetSearch = '/books?' + new URLSearchParams({status: filter, sort: order})

  return <>
    <ShelfPosition offset={Number(restore) || 0}/>
    <div className="page-heading"><h1>내 서재</h1><Link className="primary" href="#add">책 직접 등록</Link></div>
    <section className="shelf-content">
      <nav className="shelf-filters" aria-label="서재 상태">
        {(Object.entries(filters) as [Filter,string][]).map(([key,label]) =>
          <Link key={key} href={filterUrl(key)} aria-current={filter === key ? 'page' : undefined}>{label}</Link>)}
      </nav>
      <Form className="shelf-search" action="/books" scroll={false}>
        <input type="hidden" name="status" value={filter}/>
        <label>제목 또는 저자<ShelfSearchInput query={query} resetUrl={resetSearch}/></label>
        <button className="secondary">검색</button>
        <label>정렬<select name="sort" defaultValue={order} key={filter + order}>
          <option value="recent">최근 독서순</option><option value="added">최근 등록순</option>
          <option value="title">가나다순</option>
          {filter === 'completed' && <option value="completed">완독 날짜순</option>}
        </select></label>
        {query && <Link className="soft" href={resetSearch} scroll={false}>검색 초기화</Link>}
      </Form>
      {books.length ? <ul className="shelf-list">{books.map(book => <li key={book.id}>
        <ShelfRow id={book.id}>
          <div><strong>{book.title}</strong><span>{book.author}</span></div>
          <div><span>{filters[book.shelf_status]}</span>
            <div className="reading-progress">
              <progress max={book.total_pages} value={book.current_page} aria-label={book.title + ' 진도'}/>
              <span>{book.current_page} / {book.total_pages}쪽</span>
            </div>
          </div>
          <div className="shelf-meta">
            <span>{book.last_read_on ? '최근 독서 ' + book.last_read_on : '독서 기록 없음'}</span>
            <span>{duration(Number(book.seconds))}</span>
            {book.completed_on && <span>완독 {book.completed_on}</span>}
          </div>
        </ShelfRow>
      </li>)}</ul> : shelf.length
        ? <p>선택한 조건에 맞는 책이 없어요. <Link href="/books">필터 초기화</Link></p>
        : <p>아직 서재에 담은 책이 없어요. <Link href="#add">책 직접 등록</Link></p>}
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

import Link from 'next/link'
import {createProfile,googleLogin,logout} from './actions'
import {optionalSession} from '@/lib/session'
import {config} from '@/lib/supabase'
import {duration} from '@/lib/dates'
import {ActivityApplause, type ApplauseState} from './activity/applause'

type ContinueBook = {id: string, title: string, author: string, current_page: number, total_pages: number}

type FeedItem = ApplauseState & {
  book_id: string, read_on: string, title: string, author: string, total_pages: number,
  handle: string, nickname: string, seconds: number, pages: number, end_page: number | null,
  completed: boolean, note: string | null, items: number,
}

const errors: Record<string,string> = {
  login:'Google 로그인에 연결하지 못했어요. 다시 시도해 주세요.',
  config:'로그인 설정이 필요해요.',
  profile:'ID와 닉네임을 확인한 뒤 다시 시도해 주세요.',
  handle:'이미 사용 중인 ID예요. 다른 ID를 입력해 주세요.',
}

export default async function Home({searchParams}: {searchParams:Promise<{error?:string}>}) {
  const {error}=await searchParams
  const viewer=await optionalSession()
  const message=error && errors[error]
  if(!viewer) return <section className="hero card"><h1>읽고잇다 시작하기</h1><p>읽은 책과 독서 기록을 한곳에.</p>
    {message&&<p role="alert" className="error">{message}</p>}
    {config() ? <form action={googleLogin}><button className="primary">Google로 시작하기</button></form>
      : <p className="notice">개발 환경에 Supabase 연결 설정이 필요해요.</p>}
  </section>

  if(!viewer.allowed) return <section className="card narrow"><h1>초대가 필요해요</h1><p>초대받은 Google 계정으로 로그인해 주세요.</p><form action={logout}><button className="primary">로그아웃</button></form></section>

  if(!viewer.profile) return <section className="card narrow"><h1>프로필 만들기</h1><form action={createProfile}>
    <label>사용자 ID<input name="handle" required minLength={2} maxLength={24} pattern="[a-z0-9][a-z0-9\-]{1,23}" autoCapitalize="none" autoComplete="off"/><small>영문 소문자, 숫자, 하이픈을 사용해요. 가입 후 공개 주소에 쓰여요.</small></label>
    {message&&<p role="alert" className="error">{message}</p>}
    <label>닉네임<input name="nickname" required maxLength={40}/></label><button className="primary">계속하기</button>
  </form></section>

  const [{data:books,error:bookError}, {data:activities,error:feedError}] = await Promise.all([
    viewer.db.rpc('mvp_continue_reading'),
    viewer.db.rpc('mvp_home_feed_with_applause'),
  ])
  if(bookError)throw new Error('서재를 불러오지 못했어요.')
  const book=(books as ContinueBook[] | null)?.[0]
  const feed = (activities ?? []) as FeedItem[]
  return <div className="home"><h1>독서 홈</h1>
    {book ? <section className="card home-resume" aria-label="내 책 이어 읽기">
      <div>
        <h2>{book.title}</h2>
        <p>{book.author}</p>
        <div className="reading-progress">
          <progress max={book.total_pages} value={book.current_page} aria-label="독서 진도"/>
          <span>{book.current_page} / {book.total_pages}쪽</span>
        </div>
      </div>
      <Link className="primary" prefetch={false} href={'/books/'+book.id+'#reading-timer'}>이어 읽기</Link>
    </section> : <section className="card">
      <h2>이어 읽을 책이 없어요.</h2>
      <Link className="primary" href="/books">내 서재 보기</Link>
      <Link className="soft record-action" href="/books#add">책 담기</Link>
    </section>}
    <Link className="soft home-stats-link" href="/stats">내 독서 통계</Link>
    <section className="home-feed"><h2>독서 피드</h2>
      {feedError ? <p role="alert">독서 피드를 불러오지 못했어요.</p>
        : feed.length ? <ul className="book-list">{feed.map(item => <li key={item.book_id + item.read_on}>
          <div className="home-feed-byline">
            {item.handle === viewer.profile?.handle ? <span>{item.nickname}</span>
              : <Link prefetch={false} href={'/people/' + item.handle}>{item.nickname}</Link>}
            <time dateTime={item.read_on}>{item.read_on}</time>
          </div>
          <h3>{item.title}</h3>
          <p>{item.author}</p>
          <div className="home-feed-details">
            <span>{duration(Number(item.seconds))}</span>
            <span>{item.pages}쪽 읽음</span>
            {item.end_page !== null && <span>{item.end_page} / {item.total_pages}쪽</span>}
            {item.completed && <span>완독</span>}
          </div>
          {item.note && <p className="home-feed-note">{item.note}</p>}
          <ActivityApplause bookId={item.book_id} day={item.read_on} state={item}/>
          <Link className="soft home-feed-link" prefetch={false} href={`/activity/${item.book_id}/${item.read_on}?feed=1`}>기록 {item.items}건 보기</Link>
        </li>)}</ul> : <>
          <p>아직 피드에 올라온 활동이 없어요.</p>
          <Link className="secondary" href="/people">사람 찾아보기</Link>
          <Link className="soft record-action" href={book ? '/books/'+book.id+'#reading-timer' : '/books'}>내 독서 기록하기</Link>
        </>}
    </section>
  </div>
}

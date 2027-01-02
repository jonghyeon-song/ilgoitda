import Link from 'next/link'
import Form from 'next/form'
import {session} from '@/lib/session'
import {duration,isIsoDate,statsRange,todayInSeoul,type Period} from '@/lib/dates'

import {ReadingHeatmap,type Daily} from './heatmap'
import {readingLevel,shiftMonth} from '@/lib/reading-heatmap'

type CompletedBook = {book_id:string,title:string,author:string,read_on:string}
type Streaks = {current_days: number, longest_days: number, period_longest_days: number}
type StatisticsView = {period:Daily[],heatmap:Daily[],completed_books:CompletedBook[],streaks:Streaks}
type DailyRecord = {
  id:string, book_id:string, duration_seconds:number, pages_read:number, position_only:boolean, books:{title:string} | null
}

export default async function Statistics({searchParams}: {searchParams:Promise<{period?:string,day?:string,heat?:string}>}) {
  const {period:requested, day, heat}=await searchParams
  const period:Period=requested==='month'||requested==='year'?requested:'week'
  const {from,to,label}=statsRange(period)
  const today = todayInSeoul()
  const heatEnd = heat && isIsoDate(heat) && heat <= today && heat >= '1901-01-01' ? heat : today
  const heatStart = shiftMonth(heatEnd, -11)
  const viewer=await session()
  const {data,error}=await viewer.db.rpc('mvp_statistics_view',{
    p_from:from,p_to:to,p_heat_from:heatStart,p_heat_to:heatEnd,
  })
  if(error)throw new Error('통계를 불러오지 못했어요.')
  const {period:rows,heatmap,completed_books:completedBooks,streaks}=data as StatisticsView
  const isReadingDay = (row: Daily) => readingLevel(Number(row.seconds), Number(row.pages)) > 0
  const readingDays = rows.filter(isReadingDay).length
  const selectableDay = day && isIsoDate(day) && day <= today &&
    ((day >= heatStart && day <= heatEnd) || (day >= from && day <= to))
  const selectedDay = selectableDay ? day : heat ? heatEnd : heatmap.findLast(isReadingDay)?.read_on ?? heatEnd
  const inHeatmap = selectedDay >= heatStart && selectedDay <= heatEnd
  const historyFrom = inHeatmap ? heatStart : from
  const historyTo = inHeatmap ? heatEnd : to < today ? to : today
  const dayUrl = (date: string) => '/stats?' + new URLSearchParams({period, heat: heatEnd, day: date})
  const adjacentDay = (offset: number) => {
    const date = new Date(selectedDay + 'T00:00:00Z')
    date.setUTCDate(date.getUTCDate() + offset)
    return date.toISOString().slice(0, 10)
  }
  const previousDay = adjacentDay(-1)
  const nextDay = adjacentDay(1)
  const selected = heatmap.find(row => row.read_on === selectedDay) ?? rows.find(row => row.read_on === selectedDay)
  const totals=rows.reduce((sum,row)=>({
    seconds:sum.seconds+Number(row.seconds),pages:sum.pages+Number(row.pages),completed:sum.completed+Number(row.completed),
  }),{seconds:0,pages:0,completed:0})
  const history = await viewer.db.from('reading_records')
    .select('id,book_id,duration_seconds,pages_read,position_only,books(title)').eq('read_on', selectedDay)
    .order('created_at', {ascending:false}).order('id', {ascending:false})
    .overrideTypes<DailyRecord[], {merge:false}>()
  if(history?.error) throw new Error('날짜별 독서 기록을 불러오지 못했어요.')
  return <><h1>내 독서 통계</h1>
    <section className="stats-summary">
      <nav className="tabs" aria-label="통계 기간">{([['week','주간'],['month','월간'],['year','연간']] as const).map(([key,name])=>
        <Link key={key} href={'/stats?period='+key} aria-current={period===key?'page':undefined}>{name}</Link>)}</nav>
      <p>{label}</p><h2 className="count">{readingDays}일 읽었어요</h2>
      {rows.length===0&&<p>이 기간에는 독서 기록이 없어요. <Link href="/books">내 서재에서 책 보기 〉</Link></p>}
    <dl className="metrics stats-metrics" aria-label="기간별 기록">
      <div><dt>독서 시간</dt><dd>{duration(totals.seconds)}</dd></div>
      <div><dt>읽은 쪽수</dt><dd>{totals.pages}쪽</dd></div>
      <div><dt>완독한 책</dt><dd>{totals.completed}권</dd></div>
      <div><dt>기간 내 최장 연속 독서</dt><dd>{streaks.period_longest_days}일</dd></div>
    </dl></section>
    <ReadingHeatmap period={period} end={heatEnd} today={today} selected={selectedDay} rows={heatmap}/>
    {history && <section className="card" id="daily-history"><h2>날짜별 독서 이력</h2>
      <Form action="/stats" scroll={false} className="date-lookup">
        <input type="hidden" name="period" value={period}/>
        <input type="hidden" name="heat" value={heatEnd}/>
        <label>이력 날짜<input key={selectedDay} type="date" name="day" min={historyFrom} max={historyTo} defaultValue={selectedDay} required/></label>
        <button className="secondary">이력 보기</button>
      </Form>
      <nav className="day-navigation" aria-label="인접 날짜">
        {previousDay >= historyFrom && <Link href={dayUrl(previousDay)} scroll={false} prefetch={false}>이전 날</Link>}
        {nextDay <= historyTo && <Link href={dayUrl(nextDay)} scroll={false} prefetch={false}>다음 날</Link>}
      </nav>
      <p aria-live="polite">{selectedDay} · {duration(Number(selected?.seconds ?? 0))} · {selected?.pages ?? 0}쪽</p>
      {history.data?.length ? <ul className="book-list">{history.data.map(record=><li key={record.id}>
        <b>{record.books?.title ?? '책'}</b>
        <p>{duration(record.duration_seconds)} · {record.position_only ? '위치 정정' : record.pages_read+'쪽'}</p>
        <Link href={'/books/'+record.book_id+'/records/'+record.id}>기록 수정·삭제 〉</Link>
      </li>)}</ul> : <p>이날은 독서 기록이 없어요.</p>}
    </section>}
    {streaks.longest_days > 0 && <section className="card">
      <h2>연속 독서일</h2>
      <dl className="metrics">
        <div><dt>현재 연속 독서</dt><dd>{streaks.current_days}일</dd></div>
        <div><dt>역대 최장 연속 독서</dt><dd>{streaks.longest_days}일</dd></div>
      </dl>
    </section>}
    {!!rows.length&&<section className="card"><h2>날짜별 기록</h2><ul className="book-list">{rows.slice().reverse().map(row=>
      <li key={row.read_on}>
        <Link href={'/stats?period='+period+'&heat='+heatEnd+'&day='+row.read_on+'#daily-history'}>{row.read_on}</Link>
        <p>{duration(Number(row.seconds))} · {row.pages}쪽</p>
      </li>)}</ul></section>}
    {!!completedBooks.length && <section className="card">
      <h2>올해 완독한 책 · {completedBooks.length}권</h2>
      <ul className="book-list">{completedBooks.map(book => <li key={book.book_id}>
        <Link href={'/books/'+book.book_id}>{book.title}</Link>
        <p>{book.author} · <time dateTime={book.read_on}>{book.read_on}</time> 완독</p>
      </li>)}</ul>
    </section>}
  </>
}

import Link from 'next/link'
import {Frame} from '../frame'
import {session} from '@/lib/session'
import {duration,isIsoDate,statsRange,todayInSeoul,type Period} from '@/lib/dates'

type Daily = {read_on:string,seconds:number,pages:number,completed:number}
type DailyRecord = {
  id:string, book_id:string, duration_seconds:number, pages_read:number, position_only:boolean, books:{title:string} | null
}

export default async function Statistics({searchParams}: {searchParams:Promise<{period?:string,day?:string}>}) {
  const {period:requested, day}=await searchParams
  const period:Period=requested==='month'||requested==='year'?requested:'week'
  const {from,to,label}=statsRange(period)
  const viewer=await session()
  const {data,error}=await viewer.db.rpc('mvp_reading_stats',{p_from:from,p_to:to})
  if(error)throw new Error('통계를 불러오지 못했어요.')
  const rows=(data??[]) as Daily[]
  const readingDays = rows.filter(row => Number(row.seconds) > 0 || Number(row.pages) > 0).length
  const today = todayInSeoul()
  const selectedDay = day && isIsoDate(day) && day >= from && day <= to && day <= today
    ? day : rows.at(-1)?.read_on ?? today
  const totals=rows.reduce((sum,row)=>({
    seconds:sum.seconds+Number(row.seconds),pages:sum.pages+Number(row.pages),completed:sum.completed+Number(row.completed),
  }),{seconds:0,pages:0,completed:0})
  const history = period === 'year' ? null : await viewer.db.from('reading_records')
    .select('id,book_id,duration_seconds,pages_read,position_only,books(title)').eq('read_on', selectedDay)
    .order('created_at', {ascending:false}).order('id', {ascending:false})
    .overrideTypes<DailyRecord[], {merge:false}>()
  if(history?.error) throw new Error('날짜별 독서 기록을 불러오지 못했어요.')
  return <Frame nickname={viewer.profile?.nickname} active="/stats"><h1>내 독서 통계</h1>
    <div className="columns"><section className="card">
      <nav className="tabs" aria-label="통계 기간">{([['week','주간'],['month','월간'],['year','연간']] as const).map(([key,name])=>
        <Link key={key} href={'/stats?period='+key} aria-current={period===key?'page':undefined}>{name}</Link>)}</nav>
      <p>{label}</p><h2 className="count">{readingDays}일 읽었어요</h2>
      {rows.length===0&&<p>이 기간에는 독서 기록이 없어요. <Link href="/books">내 서재에서 책 보기 〉</Link></p>}
    </section><section className="card"><h2>기간별 기록</h2><dl className="metrics">
      <div><dt>독서 시간</dt><dd>{duration(totals.seconds)}</dd></div>
      <div><dt>읽은 쪽수</dt><dd>{totals.pages}쪽</dd></div>
      <div><dt>완독한 책</dt><dd>{totals.completed}권</dd></div>
    </dl></section></div>
    {!!rows.length&&<section className="card"><h2>날짜별 기록</h2><ul className="book-list">{rows.slice().reverse().map(row=>
      <li key={row.read_on}>
        {period === 'year' ? <b>{row.read_on}</b>
          : <Link href={'/stats?period='+period+'&day='+row.read_on+'#daily-history'}>{row.read_on}</Link>}
        <p>{duration(Number(row.seconds))} · {row.pages}쪽</p>
      </li>)}</ul></section>}
    {history && <section className="card" id="daily-history"><h2>날짜별 독서 이력</h2>
      <form action="/stats#daily-history">
        <input type="hidden" name="period" value={period}/>
        <label>이력 날짜<input type="date" name="day" min={from} max={today} defaultValue={selectedDay} required/></label>
        <button className="secondary">이력 보기</button>
      </form>
      {history.data?.length ? <ul className="book-list">{history.data.map(record=><li key={record.id}>
        <b>{record.books?.title ?? '책'}</b>
        <p>{duration(record.duration_seconds)} · {record.position_only ? '위치 정정' : record.pages_read+'쪽'}</p>
        <Link href={'/books/'+record.book_id+'/records/'+record.id}>기록 수정·삭제 〉</Link>
      </li>)}</ul> : <p>이날은 독서 기록이 없어요.</p>}
    </section>}
  </Frame>
}

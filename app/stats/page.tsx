import Link from 'next/link'
import {Frame} from '../frame'
import {session} from '@/lib/session'
import {duration,statsRange,type Period} from '@/lib/dates'

type Daily = {read_on:string,seconds:number,pages:number,completed:number}

export default async function Statistics({searchParams}: {searchParams:Promise<{period?:string}>}) {
  const requested=(await searchParams).period
  const period:Period=requested==='month'||requested==='year'?requested:'week'
  const {from,to,label}=statsRange(period)
  const viewer=await session()
  const {data,error}=await viewer.db.rpc('mvp_reading_stats',{p_from:from,p_to:to})
  if(error)throw new Error('통계를 불러오지 못했어요.')
  const rows=(data??[]) as Daily[]
  const totals=rows.reduce((sum,row)=>({
    seconds:sum.seconds+Number(row.seconds),pages:sum.pages+Number(row.pages),completed:sum.completed+Number(row.completed),
  }),{seconds:0,pages:0,completed:0})
  return <Frame nickname={viewer.profile?.nickname} active="/stats"><h1>내 독서 통계</h1>
    <div className="columns"><section className="card">
      <nav className="tabs" aria-label="통계 기간">{([['week','주간'],['month','월간'],['year','연간']] as const).map(([key,name])=>
        <Link key={key} href={'/stats?period='+key} aria-current={period===key?'page':undefined}>{name}</Link>)}</nav>
      <p>{label}</p><h2 className="count">{rows.length}일 읽었어요</h2>
      {rows.length===0&&<p>이 기간에는 독서 기록이 없어요. <Link href="/books">내 서재에서 책 보기 〉</Link></p>}
    </section><section className="card"><h2>기간별 기록</h2><dl className="metrics">
      <div><dt>독서 시간</dt><dd>{duration(totals.seconds)}</dd></div>
      <div><dt>읽은 쪽수</dt><dd>{totals.pages}쪽</dd></div>
      <div><dt>완독한 책</dt><dd>{totals.completed}권</dd></div>
    </dl></section></div>
    {!!rows.length&&<section className="card"><h2>날짜별 기록</h2><ul className="book-list">{rows.slice().reverse().map(row=>
      <li key={row.read_on}><b>{row.read_on}</b><p>{duration(Number(row.seconds))} · {row.pages}쪽</p></li>)}</ul></section>}
  </Frame>
}

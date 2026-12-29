import Link from 'next/link'
import {duration} from '@/lib/dates'
import {heatmapDates, monthEnd, readingLevel, shiftMonth} from '@/lib/reading-heatmap'

export type Daily = {read_on: string, seconds: number, pages: number, completed: number}

export function ReadingHeatmap({period, end, today, selected, rows}: {
  period: string, end: string, today: string, selected: string, rows: Daily[]
}) {
  const byDate = new Map(rows.map(row => [row.read_on, row]))
  const url = (heat: string, day?: string) =>
    '/stats?period=' + period + '&heat=' + heat + (day ? '&day=' + day + '#daily-history' : '#heatmap')
  return <section className="card" id="heatmap">
    <h2>독서 히트맵</h2>
    {[12, 3].map(months => {
      const start = shiftMonth(end, 1 - months)
      const days = heatmapDates(start, end)
      const weeks = Math.ceil(days.length / 7)
      const previous = monthEnd(shiftMonth(end, -months))
      const next = monthEnd(shiftMonth(end, months))
      return <div className={months === 3 ? 'heatmap-mobile' : 'heatmap-desktop'} key={months}>
        <nav aria-label="히트맵 기간">
          <Link href={url(previous)}>이전 {months}개월</Link>
          <span>{start.slice(0, 7)} ~ {end.slice(0, 7)}</span>
          {end < today && <Link href={url(next < today ? next : today)}>다음 {months}개월</Link>}
        </nav>
        <div className="heatmap-layout">
          <div className="heatmap-weekdays" aria-hidden="true">
            {['월','화','수','목','금','토','일'].map(day => <span key={day}>{day}</span>)}
          </div>
          <div className="heatmap-grid" style={{gridTemplateColumns: 'repeat(' + weeks + ', minmax(0, 1fr))'}}>
            {days.map((day, index) => {
              if (!day) return <span key={index}/>
              const row = byDate.get(day)
              const seconds = Number(row?.seconds ?? 0)
              const pages = Number(row?.pages ?? 0)
              const level = readingLevel(seconds, pages)
              const label = day + ' · ' + duration(seconds) + ' · ' + pages + '쪽 · ' + level + '단계'
              return <Link key={day} href={url(end, day)} className="heatmap-cell" data-level={level}
                aria-label={label} aria-current={day === selected ? 'date' : undefined} title={label} prefetch={false}/>
            })}
          </div>
        </div>
      </div>
    })}
    <div className="heatmap-legend" aria-label="독서량 단계">
      적음 {[0,1,2,3,4].map(level => <span key={level} className="heatmap-cell" data-level={level} aria-hidden="true"/>)} 많음
    </div>
  </section>
}

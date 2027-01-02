'use client'

import {useState, type KeyboardEvent} from 'react'
import Link from 'next/link'
import {duration} from '@/lib/dates'
import {heatmapDates, monthEnd, readingLevel, shiftMonth} from '@/lib/reading-heatmap'

export type Daily = {read_on: string, seconds: number, pages: number, completed: number}

export function ReadingHeatmap({period, end, today, selected, rows}: {
  period: string, end: string, today: string, selected: string, rows: Daily[]
}) {
  function moveFocus(event: KeyboardEvent<HTMLDivElement>, mobile: boolean) {
    const increments: Record<string, number> = mobile
      ? {ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7}
      : {ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1}
    const increment = increments[event.key]
    if (increment === undefined && event.key !== 'Home' && event.key !== 'End') return
    const cells = Array.from(event.currentTarget.querySelectorAll<HTMLAnchorElement>('a.heatmap-cell'))
    const index = cells.findIndex(cell => cell === event.target)
    if (index < 0) return
    event.preventDefault()
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? cells.length - 1 : index + increment
    cells[next]?.focus()
  }

  const [expanded, setExpanded] = useState(false)
  const byDate = new Map(rows.map(row => [row.read_on, row]))
  const url = (heat: string, day?: string) =>
    '/stats?period=' + period + '&heat=' + heat + (day ? '&day=' + day : '#heatmap')
  return <section className="content-section" id="heatmap">
    <div className="page-heading"><h2>독서 히트맵</h2>
      <button className="secondary calendar-toggle" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
        {expanded ? '월간 달력 닫기' : '월간 달력으로 선택'}
      </button>
    </div>
    {[12, 1].map(months => {
      const mobile = months === 1
      const selectedMonthEnd = monthEnd(selected)
      const visibleEnd = mobile && selectedMonthEnd < end ? selectedMonthEnd : end
      const start = shiftMonth(visibleEnd, 1 - months)
      const days = heatmapDates(start, visibleEnd)
      const tabStop = days.includes(selected) ? selected : visibleEnd
      const weeks = Math.ceil(days.length / 7)
      const previous = monthEnd(shiftMonth(visibleEnd, -months))
      const next = monthEnd(shiftMonth(visibleEnd, months))
      return <div className={mobile ? (expanded ? 'heatmap-mobile expanded' : 'heatmap-mobile') : 'heatmap-desktop'} key={months}>
        <nav aria-label="히트맵 기간">
          <Link href={url(previous)}>{mobile ? '이전 달' : '이전 12개월'}</Link>
          <span>{mobile ? start.slice(0, 7) : start.slice(0, 7) + ' ~ ' + end.slice(0, 7)}</span>
          {visibleEnd < today && <Link href={url(next < today ? next : today)}>{mobile ? '다음 달' : '다음 12개월'}</Link>}
        </nav>
        <div className="heatmap-layout">
          <div className="heatmap-weekdays" aria-hidden="true">
            {['월','화','수','목','금','토','일'].map(day => <span key={day}>{day}</span>)}
          </div>
          <div className="heatmap-grid" onKeyDown={event => moveFocus(event, mobile)}
            style={mobile ? undefined : {gridTemplateColumns: 'repeat(' + weeks + ', minmax(0, 1fr))'}}>
            {days.map((day, index) => {
              if (!day) return <span key={index}/>
              const row = byDate.get(day)
              const seconds = Number(row?.seconds ?? 0)
              const pages = Number(row?.pages ?? 0)
              const level = readingLevel(seconds, pages)
              const label = day + ' · ' + duration(seconds) + ' · ' + pages + '쪽 · ' + level + '단계'
              return <Link key={day} href={url(end, day)} className="heatmap-cell" data-level={level}
                scroll={false} tabIndex={day === tabStop ? 0 : -1}
                aria-label={label} aria-current={day === selected ? 'date' : undefined} title={label} prefetch={false}>{mobile ? Number(day.slice(-2)) : null}</Link>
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

export function readingLevel(seconds: number, pages: number) {
  if (seconds >= 3600) return 4
  if (seconds >= 1800) return 3
  if (seconds >= 900) return 2
  return seconds > 0 || pages > 0 ? 1 : 0
}

const date = (value: string) => new Date(value + 'T00:00:00Z')
const iso = (value: Date) => value.toISOString().slice(0, 10)

export function shiftMonth(value: string, offset: number) {
  const shifted = date(value)
  shifted.setUTCDate(1)
  shifted.setUTCMonth(shifted.getUTCMonth() + offset)
  return iso(shifted)
}

export function monthEnd(value: string) {
  const end = date(shiftMonth(value, 1))
  end.setUTCDate(0)
  return iso(end)
}

export function heatmapDates(from: string, to: string) {
  const cursor = date(from)
  const leading = (cursor.getUTCDay() + 6) % 7
  const days: (string | null)[] = Array(leading).fill(null)
  while (iso(cursor) <= to) {
    days.push(iso(cursor))
    cursor.setUTCDate(cursor.getUTCDate() + 1)
  }
  return days
}

export function heatmapEnd(end: string, selected: string | undefined, today: string) {
  if (!selected || (selected >= shiftMonth(end, -11) && selected <= end)) return end
  const last = monthEnd(selected)
  return last < today ? last : today
}

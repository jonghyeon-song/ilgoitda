export type Period = 'week' | 'month' | 'year'
const seoul = new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'})

export function todayInSeoul() {
  const parts = Object.fromEntries(seoul.formatToParts(new Date()).map(part => [part.type, part.value]))
  return [parts.year, parts.month, parts.day].join('-')
}

export function isIsoDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000-')) return false
  const date = new Date(value + 'T00:00:00Z')
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
}

export function statsRange(period:Period) {
  const [y, month, d] = todayInSeoul().split('-').map(Number)
  const m = month - 1
  const today = new Date(Date.UTC(y,m,d))
  let from:Date, to:Date
  if(period==='week'){
    const monday=d-(today.getUTCDay()+6)%7
    from=new Date(Date.UTC(y,m,monday))
    to=new Date(Date.UTC(y,m,monday+6))
  }else if(period==='month'){
    from=new Date(Date.UTC(y,m,1))
    to=new Date(Date.UTC(y,m+1,0))
  }else{
    from=new Date(Date.UTC(y,0,1))
    to=new Date(Date.UTC(y,11,31))
  }
  const iso = (date:Date)=>date.toISOString().slice(0,10)
  const label = period==='week' ? iso(from)+' ~ '+iso(to) : period==='month' ? y+'년 '+(m+1)+'월' : y+'년'
  return {from:iso(from),to:iso(to),label}
}

export function duration(seconds:number) {
  const hours=Math.floor(seconds/3600), minutes=Math.floor(seconds/60)%60, remainder=seconds%60
  return [hours&&hours+'시간',minutes&&minutes+'분',remainder&&remainder+'초'].filter(Boolean).join(' ') || '0분'
}

'use client'

import {useActionState,useEffect,useState} from 'react'
import {readingTimerKey} from '@/lib/reading-timer-storage'
import type {SaveResult} from '@/app/actions'

type Timer = {bookId:string, request:string, started:number|null, seconds:number}
type Props = {
  userId:string
  bookId:string
  page:number
  total:number
  request:string
  saved?:string
  action:(state:SaveResult,form:FormData)=>Promise<SaveResult>
}

function elapsed(timer:Timer|null, now:number) {
  return timer ? Math.min(86400,timer.seconds+(timer.started===null?0:Math.max(0,Math.floor((now-timer.started)/1000)))) : 0
}

export function ReadingForm({userId,bookId,page,total,request,saved,action}:Props) {
  const key=readingTimerKey(userId)
  const [timer,setTimer]=useState<Timer|null>(null)
  const [ready,setReady]=useState(false)
  const [now,setNow]=useState(0)
  const [formState,submit,pending]=useActionState(action,{error:''})
  const [minutes,setMinutes]=useState('')
  const [lastPage,setLastPage]=useState('')
  const [note,setNote]=useState('')
  useEffect(()=>{
    try {
      const stored=JSON.parse(localStorage.getItem(key)||'null') as Timer|null
      if (stored&&saved&&stored.request===saved) localStorage.removeItem(key)
      else setTimer(stored)
    } catch {}
    setNow(Date.now());setReady(true)
    if(saved){setMinutes('');setLastPage('');setNote('')}
    const tick=()=>setNow(Date.now())
    const interval=window.setInterval(tick,1000)
    document.addEventListener('visibilitychange',tick)
    return ()=>{clearInterval(interval);document.removeEventListener('visibilitychange',tick)}
  },[key,saved])

  function update(next:Timer|null){
    setTimer(next);setNow(Date.now())
    try {
      if(next)localStorage.setItem(key,JSON.stringify(next))
      else localStorage.removeItem(key)
    }catch{}
  }
  const own=timer?.bookId===bookId?timer:null
  const seconds=elapsed(own,now)
  return <>
    <section className="card" id="reading-timer" tabIndex={-1}><h2>독서 타이머</h2>
      <p>마지막 위치 · {page} / {total}쪽</p>
      <output className="timer" aria-label="경과 시간">{[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(n=>String(n).padStart(2,'0')).join(':')}</output>
      {ready&&timer&&!own&&<p><a href={'/books/'+timer.bookId}>다른 책의 진행 중인 타이머로 돌아가기 〉</a></p>}
      {own?.started!=null
        ? <button className="secondary" onClick={()=>update({...own,started:null,seconds:elapsed(own,Date.now())})}>일시정지</button>
        : <button className="primary" disabled={!ready||!!timer&&!own} onClick={()=>update(own?{...own,started:Date.now()}:{bookId,request:crypto.randomUUID(),started:Date.now(),seconds:0})}>{own?'다시 시작':'독서 시작'}</button>}
      {own&&<button className="soft" onClick={()=>update(null)}>타이머 초기화</button>}
    </section>
    <section className="card"><h2>독서 기록 저장</h2><p>{own?'타이머 기록을 사용하거나 시간과 쪽수를 직접 입력할 수 있어요.':'시간이나 읽고 멈춘 쪽을 직접 기록해요.'}</p>
      <form action={submit} onSubmit={(event)=>{
        if(!own)return
        const input=event.currentTarget.elements.namedItem('elapsed') as HTMLInputElement
        const stopped={...own,started:null,seconds:elapsed(own,Date.now())}
        input.value=String(stopped.seconds)
        update(stopped)
      }}>
        <input type="hidden" name="request" value={own?.request??request}/>
        <input type="hidden" name="elapsed" value={seconds}/>
        <input type="hidden" name="timer" value={own?'on':''}/>
        <div className="form-grid">
          <label>독서 시간 (분)<input name="minutes" type="number" inputMode="numeric" min={0} max={1440} value={minutes} onChange={e=>setMinutes(e.target.value)} placeholder={own?'비우면 타이머 시간 사용':'예. 20'}/></label>
          <label>읽고 멈춘 쪽<input name="page" type="number" inputMode="numeric" min={page} max={total} value={lastPage} onChange={e=>setLastPage(e.target.value)} placeholder={page+' ~ '+total}/></label>
        </div>
        <label>한 줄 감상 <small>선택</small><textarea name="note" maxLength={150} rows={3} value={note} onChange={e=>setNote(e.target.value)}/></label>
        {formState.error&&<p role="alert" className="error">{formState.error}</p>}
        <p className="hint">이 단계의 기록은 본인만 볼 수 있어요.</p>
        <button className="primary" disabled={!ready||pending}>{pending?'저장 중…':'기록 저장'}</button>
      </form>
    </section>
  </>
}

'use client'

import {useActionState} from 'react'
import {setActivityApplause} from '@/app/actions'

export type ApplauseState = {applause_count: number, applauded: boolean, can_applaud: boolean}

export function ActivityApplause({bookId, day, state}: {bookId: string, day: string, state: ApplauseState}) {
  const [result, action, pending] = useActionState(
    setActivityApplause.bind(null, bookId, day, !state.applauded),
    {error: ''},
  )
  if (!state.can_applaud) return <p>박수 {state.applause_count}개</p>
  return <form action={action}>
    <button className={state.applauded ? 'primary' : 'secondary'} disabled={pending} aria-pressed={state.applauded}>
      박수 <span>{state.applause_count}개</span>
    </button>
    {result.error && <p role="alert" className="error">{result.error}</p>}
  </form>
}

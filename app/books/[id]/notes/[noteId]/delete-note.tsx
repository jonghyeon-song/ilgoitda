'use client'

import {useActionState, useState} from 'react'
import type {SaveResult} from '@/app/actions'

export function DeleteNote({remove}: {
  remove: (state: SaveResult, form: FormData) => Promise<SaveResult>
}) {
  const [confirming, setConfirming] = useState(false)
  const [state, action, pending] = useActionState(remove, {error: ''})
  if (!confirming) {
    return <button type="button" className="soft error" onClick={() => setConfirming(true)}>삭제하기</button>
  }
  return <form action={action} aria-label="노트 삭제 확인">
    <p>이 노트를 삭제할까요? 삭제하면 되돌릴 수 없어요.</p>
    {state.error && <p className="error" role="alert">{state.error}</p>}
    <button type="button" className="secondary" disabled={pending} onClick={() => setConfirming(false)}>취소</button>
    <button className="soft error" disabled={pending}>{pending ? '삭제 중…' : '노트 삭제'}</button>
  </form>
}

'use client'

import {useActionState, useState} from 'react'
import type {SaveResult} from '@/app/actions'

type NoteAction = (state: SaveResult, form: FormData) => Promise<SaveResult>

export function NoteForm({save, body = ''}: {save: NoteAction, body?: string}) {
  const [state, action, pending] = useActionState(save, {error: ''})
  const [text, setText] = useState(body)
  return <form action={action}>
    <label>노트 내용<textarea name="body" rows={5} required maxLength={10000}
      value={text} onChange={event => setText(event.target.value)}/></label>
    {state.error && <p className="error" role="alert">{state.error}</p>}
    <button className="primary" disabled={pending}>{pending ? '저장 중…' : '노트 저장'}</button>
  </form>
}

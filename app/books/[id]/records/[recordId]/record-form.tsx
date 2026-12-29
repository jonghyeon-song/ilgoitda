'use client'

import Link from 'next/link'
import {useActionState, useEffect, useRef, useState} from 'react'
import type {SaveResult} from '@/app/actions'

type Action = (state: SaveResult, form: FormData) => Promise<SaveResult>

export function RecordForm({record, totalPages, today, bookUrl, edit, remove}: {
  record: {read_on: string, duration_seconds: number, reported_page: number | null, position_only: boolean, note: string}
  totalPages: number
  today: string
  bookUrl: string
  edit: Action
  remove: Action
}) {
  const [editState, submitEdit, saving] = useActionState(edit, {error: ''})
  const [deleteState, submitDelete, deleting] = useActionState(remove, {error: ''})
  const [showDelete, setShowDelete] = useState(false)
  const [fields, setFields] = useState({
    date: record.read_on,
    hours: String(Math.floor(record.duration_seconds / 3600)),
    minutes: String(Math.floor(record.duration_seconds / 60) % 60),
    seconds: String(record.duration_seconds % 60),
    page: record.reported_page === null ? '' : String(record.reported_page),
    positionOnly: record.position_only,
    note: record.note,
  })
  const deleteTitle = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    if (showDelete) deleteTitle.current?.focus()
  }, [showDelete])

  function change<K extends keyof typeof fields>(key: K, value: (typeof fields)[K]) {
    setFields(current => ({...current, [key]: value}))
  }

  return <>
    <form action={submitEdit} hidden={showDelete}>
      <label>읽은 날짜<input name="date" type="date" max={today} value={fields.date} onChange={event => change('date', event.target.value)} required/></label>
      <fieldset className="record-time">
        <legend>독서 시간</legend>
        {([['hours', '시간', 24], ['minutes', '분', 59], ['seconds', '초', 59]] as const).map(([key, label, max]) =>
          <label key={key}>{label}<input name={key} type="number" min={0} max={max} inputMode="numeric"
            value={fields[key]} onChange={event => change(key, event.target.value)}/></label>)}
      </fieldset>
      <label>읽고 멈춘 쪽<input name="page" type="number" min={0} max={totalPages} inputMode="numeric"
        value={fields.page} onChange={event => change('page', event.target.value)}/></label>
      <label className="record-check"><input name="positionOnly" type="checkbox" checked={fields.positionOnly}
        onChange={event => change('positionOnly', event.target.checked)}/> 읽은 양에 더하지 않고 위치만 정정</label>
      <label>한 줄 감상<textarea name="note" maxLength={150} rows={3}
        value={fields.note} onChange={event => change('note', event.target.value)}/></label>
      {editState.error && <p className="error" role="alert">{editState.error}</p>}
      <button className="primary" disabled={saving}>{saving ? '저장 중…' : '수정 완료'}</button>
      <Link className="soft record-action" href={bookUrl}>취소</Link>
      <button type="button" className="soft error" disabled={saving} onClick={() => setShowDelete(true)}>삭제하기</button>
    </form>
    {showDelete && <form action={submitDelete} aria-labelledby="delete-record-title">
      <h2 ref={deleteTitle} tabIndex={-1} id="delete-record-title">이 기록을 삭제할까요?</h2>
      <p>삭제하면 되돌릴 수 없어요. 책 진도와 통계를 다시 계산해요.</p>
      {deleteState.error && <p className="error" role="alert">{deleteState.error}</p>}
      <button type="button" className="secondary" disabled={deleting} onClick={() => setShowDelete(false)}>취소</button>
      <button className="soft error" disabled={deleting}>{deleting ? '삭제 중…' : '기록 삭제'}</button>
    </form>}
  </>
}

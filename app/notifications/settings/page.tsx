import Link from 'next/link'
import {session} from '@/lib/session'
import {saveReminderSettings} from '../actions'

const days = ['월', '화', '수', '목', '금', '토', '일']

export default async function ReminderSettings({searchParams}: {
  searchParams: Promise<{error?: string, saved?: string}>
}) {
  const {db} = await session()
  const {error: saveError, saved} = await searchParams
  const {data, error} = await db.rpc('mvp_reminder_settings').single()
  if (error || !data) throw new Error('알림 설정을 불러오지 못했어요.')
  const {enabled, weekdays, reminder_time} = data as {enabled: boolean, weekdays: number[], reminder_time: string}

  return <>
    <Link className="back" href="/notifications">‹ 알림함</Link>
    <h1>알림 설정</h1>
    <section className="card">
      <h2>독서 리마인더</h2>
      <p>설정한 시간 이후 앱을 열면 알림함에서 확인할 수 있어요.</p>
      {saved === '1' && <p className="notice" role="status">알림 설정을 저장했어요.</p>}
      {saveError && <p role="alert" className="error">
        {saveError === 'input' ? '요일을 하나 이상 고르고 시각을 확인해 주세요.' : '알림 설정을 저장하지 못했어요.'}
      </p>}
      <form action={saveReminderSettings}>
        <label className="record-check"><input type="checkbox" name="enabled" defaultChecked={enabled}/> 독서 리마인더 켜기</label>
        <fieldset className="reminder-days">
          <legend>요일</legend>
          {days.map((day, i) => <label key={day} className="record-check">
            <input type="checkbox" name="weekdays" value={i + 1} defaultChecked={weekdays.includes(i + 1)}/> {day}
          </label>)}
        </fieldset>
        <label>시각 (한국 시간)<input type="time" name="time" defaultValue={reminder_time.slice(0, 5)} required/></label>
        <button className="primary">알림 설정 저장</button>
      </form>
    </section>
  </>
}

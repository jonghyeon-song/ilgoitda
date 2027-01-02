import Link from 'next/link'
import {session} from '@/lib/session'
import {readReminder} from './actions'

type Reminder = {reminder_day: string, created_at: string, read_at: string | null}
const pageSize = 20

export default async function Notifications({searchParams}: {
  searchParams: Promise<{page?: string, error?: string}>
}) {
  const {db} = await session()
  const {page: requested, error: readError} = await searchParams
  const input = Number(requested)
  const page = Number.isSafeInteger(input) && input > 0 && input <= 10000000 ? input : 1
  const [{data, error}, unread] = await Promise.all([
    db.rpc('mvp_notification_inbox', {p_offset: (page - 1) * pageSize}),
    db.rpc('mvp_notification_unread'),
  ])
  if (error || unread.error) throw new Error('알림을 불러오지 못했어요.')
  const reminders = (data ?? []) as Reminder[]

  return <div className="inbox">
    <div className="page-heading"><h1>알림함</h1><Link href="/notifications/settings">알림 설정</Link></div>
    <section>
      {readError === 'read' && <p className="error" role="alert">알림을 처리하지 못했어요.</p>}
      <div className="page-heading"><h2>읽지 않은 알림 {Number(unread.data)}건</h2>
      {Number(unread.data) > 0 && <form action={readReminder.bind(null, null, false, page)}>
        <button className="soft">모두 읽음</button>
      </form>}
      </div>
      {reminders.length ? <ul className="book-list">{reminders.slice(0, pageSize).map(reminder => <li key={reminder.reminder_day}>
        <div className="notification-actions">
          <form className="notification-open" action={readReminder.bind(null, reminder.reminder_day, true, page)}>
            <button>
              <strong>독서할 시간이에요</strong>
              <span><time dateTime={reminder.reminder_day}>{reminder.reminder_day}</time>
                {!reminder.read_at && <strong className="unread-label">읽지 않음</strong>}
              </span>
              <span className="soft">읽으러 가기</span>
            </button>
          </form>
          {!reminder.read_at && <form action={readReminder.bind(null, reminder.reminder_day, false, page)}>
            <button className="soft">읽음 표시</button>
          </form>}
        </div>
      </li>)}</ul> : <p>이 페이지에 표시할 알림이 없어요.</p>}
      {(page > 1 || reminders.length > pageSize) && <nav aria-label="알림 페이지">
        {page > 1 && <Link href={'/notifications?page=' + (page - 1)}>이전</Link>}
        {reminders.length > pageSize && <Link href={'/notifications?page=' + (page + 1)}>다음</Link>}
      </nav>}
    </section>
  </div>
}

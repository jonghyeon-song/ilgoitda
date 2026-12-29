import Link from 'next/link'
import {notFound} from 'next/navigation'
import {setFollow} from '@/app/actions'
import {Frame} from '@/app/frame'
import {relationship, type Person} from '@/lib/people'
import {session} from '@/lib/session'

export default async function Profile({params, searchParams}: {
  params: Promise<{handle: string}>, searchParams: Promise<{error?: string}>,
}) {
  const {handle} = await params
  const {error: notice} = await searchParams
  if (!/^[a-z0-9][a-z0-9-]{1,23}$/.test(handle)) notFound()
  const viewer = await session()
  const {data, error} = await viewer.db.rpc('mvp_people', {p_query: handle, p_exact: true})
  if (error) throw new Error('프로필을 불러오지 못했어요.')
  const person = (data as Person[] | null)?.[0]
  if (!person) notFound()
  return <Frame nickname={viewer.profile?.nickname} active="/people">
    <Link className="back" href="/people">‹ 사람 찾아보기</Link>
    <section className="card">
      <h1>{person.nickname}</h1><p>@{person.handle} · {relationship(person)}</p>
      {notice && <p role="alert" className="error">팔로우 상태를 바꾸지 못했어요.</p>}
      <form action={setFollow.bind(null, person.handle, !person.following)}>
        {person.following && person.follows_you && <p>팔로우를 끊으면 서로의 친구 전용 활동을 볼 수 없어요.</p>}
        <button className={person.following ? 'secondary' : 'primary'}>{person.following ? '팔로우 끊기' : '팔로우'}</button>
      </form>
    </section>
  </Frame>
}

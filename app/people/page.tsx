import Link from 'next/link'
import {Frame} from '../frame'
import {session} from '@/lib/session'

import {relationship, type Person} from '@/lib/people'

export default async function People({searchParams}: {searchParams: Promise<{q?: string}>}) {
  const {q} = await searchParams
  const query = typeof q === 'string' ? q.trim().slice(0, 40) : ''
  const viewer = await session()
  const {data, error} = await viewer.db.rpc('mvp_people', {p_query: query})
  if (error) throw new Error('사용자를 불러오지 못했어요.')
  const people = (data ?? []) as Person[]
  return <Frame nickname={viewer.profile?.nickname} active="/people">
    <h1>사람 찾아보기</h1>
    <section className="card">
      <form action="/people">
        <label>사용자 ID 또는 닉네임<input type="search" name="q" maxLength={40} defaultValue={query}/></label>
        <button className="primary">검색</button>
      </form>
    </section>
    <section className="card">
      <h2>{query ? '검색 결과' : '내 관계'}</h2>
      {people.length ? <ul className="book-list">
        {people.map(person => <li key={person.handle}>
          <Link prefetch={false} href={'/people/' + person.handle}>{person.nickname} @{person.handle}</Link>
          <p>{relationship(person)}</p>
        </li>)}
      </ul> : <p>{query ? '일치하는 사용자가 없어요.' : '다른 사용자를 찾아 팔로우해 보세요.'}</p>}
    </section>
  </Frame>
}

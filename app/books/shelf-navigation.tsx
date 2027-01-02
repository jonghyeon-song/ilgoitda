'use client'

import Link from 'next/link'
import {useRouter} from 'next/navigation'
import {useLayoutEffect, type ReactNode} from 'react'

export function ShelfRow({id, children}: {id: string, children: ReactNode}) {
  const router = useRouter()
  const href = '/books/' + id
  return <Link className="shelf-row" href={href} onNavigate={event => {
    event.preventDefault()
    const params = new URLSearchParams(location.search)
    params.delete('error')
    params.set('restore', String(Math.round(window.scrollY)))
    router.push(href + '?' + new URLSearchParams({shelfReturn: params.toString()}))
  }}>{children}</Link>
}

export function ShelfPosition({offset}: {offset: number}) {
  useLayoutEffect(() => {
    if (Number.isFinite(offset) && offset > 0) window.scrollTo(0, offset)
  }, [offset])
  return null
}

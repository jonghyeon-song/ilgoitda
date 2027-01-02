'use client'

import Link from 'next/link'
import {useRouter} from 'next/navigation'
import {useLayoutEffect, useRef, type ReactNode} from 'react'

export function ShelfRow({id, children}: {id: string, children: ReactNode}) {
  const router = useRouter()
  const href = '/books/' + id
  const activationOffset = useRef<number | null>(null)
  const readOffset = () => Math.round(document.scrollingElement?.scrollTop ?? window.scrollY)
  return <Link className="shelf-row" href={href} onPointerDown={event => {
    activationOffset.current = event.button === 0 ? readOffset() : null
  }} onPointerCancel={() => {
    activationOffset.current = null
  }} onKeyDown={event => {
    if (event.key === 'Enter') activationOffset.current = readOffset()
  }} onBlur={() => {
    activationOffset.current = null
  }} onNavigate={event => {
    event.preventDefault()
    const params = new URLSearchParams(location.search)
    params.delete('error')
    params.set('restore', String(activationOffset.current ?? readOffset()))
    activationOffset.current = null
    router.push(href + '?' + new URLSearchParams({shelfReturn: params.toString()}))
  }}>{children}</Link>
}

export function ShelfPosition({offset}: {offset: number}) {
  useLayoutEffect(() => {
    if (!Number.isFinite(offset) || offset <= 0) return
    // Wait for the returned list to be committed before restoring its position.
    const frame = requestAnimationFrame(() => window.scrollTo(0, offset))
    return () => cancelAnimationFrame(frame)
  }, [offset])
  return null
}

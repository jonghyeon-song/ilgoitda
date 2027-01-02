'use client'

import {useEffect, useRef} from 'react'
import {useRouter} from 'next/navigation'

export function ShelfSearchInput({query, resetUrl}: {query: string, resetUrl: string}) {
  const router = useRouter()
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (input.current) input.current.value = query
  }, [query])

  return <input ref={input} type="search" name="q" defaultValue={query} maxLength={120}
    onChange={event => {
      if (query && event.currentTarget.value === '') router.replace(resetUrl, {scroll: false})
    }}/>
}

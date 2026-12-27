'use client'

export default function ErrorPage({reset}: {reset:()=>void}) {
  return <main className="main"><section className="card"><h1>화면을 열지 못했어요</h1><p>잠시 뒤 다시 시도해 주세요.</p><button className="primary" onClick={reset}>다시 시도</button></section></main>
}

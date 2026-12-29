import Link from 'next/link'

export default function WithdrawalComplete() {
  return <section className="card">
    <h1>계정 탈퇴가 완료됐어요</h1>
    <Link className="primary" href="/">첫 화면으로</Link>
  </section>
}

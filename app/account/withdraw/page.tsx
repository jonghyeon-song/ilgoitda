import {session} from '@/lib/session'
import {hasWithdrawal, withdrawalAdmin} from '@/lib/withdrawal'
import {cancelWithdrawal, confirmWithdrawal, startWithdrawal} from './actions'

const messages: Record<string, string> = {
  account: '현재 로그인한 계정과 같은 Google 계정을 선택해 주세요.',
  auth: 'Google 재인증을 완료하지 못했어요. 다시 시도해 주세요.',
  expired: '재인증 시간이 지났어요. 다시 인증해 주세요.',
  confirm: '삭제 내용을 확인한 뒤 체크해 주세요.',
  config: '현재 이 환경에서는 탈퇴를 진행할 수 없어요.',
  delete: '탈퇴를 완료하지 못했어요. 다시 시도해 주세요.',
}

export default async function WithdrawPage({searchParams}: {searchParams: Promise<{error?: string}>}) {
  const {db, userId} = await session()
  const {error} = await searchParams
  const confirmed = await hasWithdrawal('confirmed', db, userId)
  const enabled = !!withdrawalAdmin()
  return <section className="card">
    <h1>{confirmed ? '탈퇴 최종 확인' : '계정 탈퇴'}</h1>
    <p>탈퇴하면 계정과 프로필, 서재, 독서 기록과 통계, 비공개 노트, 공유 활동 및 팔로우 관계가 삭제돼요. 현재 초대도 해제돼요.</p>
    <p>삭제한 데이터는 되돌릴 수 없으며 모든 기기에서 로그아웃돼요.</p>
    {error && Object.hasOwn(messages, error) && <p className="error" role="alert">{messages[error]}</p>}
    {!enabled && !error && <p role="status">{messages.config}</p>}
    {confirmed ? <form action={confirmWithdrawal}>
      <label className="record-check"><input type="checkbox" name="confirm" value="yes" required/> 삭제 내용을 확인했어요.</label>
      <button className="secondary error" disabled={!enabled}>계정과 데이터 삭제</button>
    </form> : <form action={startWithdrawal}>
      <button className="primary" disabled={!enabled}>Google로 본인 확인</button>
    </form>}
    <form action={cancelWithdrawal}><button className="soft">취소</button></form>
  </section>
}

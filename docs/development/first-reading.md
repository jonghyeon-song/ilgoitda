# MVP 첫 독서 기록 구현

## 범위

Google 로그인 → 초대 확인 → 프로필 등록 → 책 직접 등록 → 독서 저장 → 개인 통계. 화면과 버튼의 구성은 [통합 시안](../design/integrated-reading-flow/README.md), 기술 선택은 [MVP 기술 스택](tech-stack.md)을 따른다.

- 인증은 Supabase Auth, 데이터는 Postgres에 저장한다. 사용자는 본인의 서재와 기록을 읽는다. 초대는 계정 이메일과 대조하고 초대 목록은 관리자만 관리한다.
- 기록 저장 함수는 책 행을 잠그고 읽은 쪽수와 완독 여부를 계산한 뒤 기록과 책 진도를 함께 저장한다. 같은 요청 ID와 동일 내용의 재시도는 기존 기록을 반환한다. 실패한 저장은 진도를 변경하지 않는다.
- 통계에는 주간·월간·연간 독서일, 시간, 쪽수와 완독 권수를 표시한다. 첫 구현은 한국 시간 기준이며 주간은 월요일에 시작한다.
- 진행 중 타이머는 시작 시각과 누적 시간으로 같은 브라우저에서 복원한다. 기기 간 타이머 동기화는 별도 구현 범위다.

## 개발 환경

Node.js 22와 npm을 사용한다. 승인한 Supabase 프로젝트를 준비한 뒤 아래 구성을 적용한다.

1. 프로젝트에 [첫 독서 기록 마이그레이션](../../supabase/migrations/202612270001_first_reading.sql)을 적용한다. 개발과 운영 프로젝트를 분리한다.
2. [Supabase Google 로그인 가이드](https://supabase.com/docs/guides/auth/social-sign-in/auth-google)에 따라 Google 제공자와 콜백 URL을 구성한다. 초대 테스트 프로젝트는 Google 로그인만 제공한다.
3. 관리자 전용 SQL 편집기에서 `private.mvp_invites`에 초대할 Google 계정 이메일을 소문자로 등록한다. 실제 계정 이메일과 OAuth 비밀키는 저장소에 넣지 않는다.
4. `.env.example`을 참고해 로컬 `.env.local`과 Vercel 환경에 Supabase URL, 공개 키, `APP_ORIGIN`을 설정한다. 프로젝트의 Supabase Redirect URL 허용 목록에 각 앱 주소의 `/auth/callback`을 등록한다. Vercel의 Node.js는 22로 맞춘다.
5. `npm ci` 후 `npm run dev`를 실행한다.

## 검증

- `npm test`는 로컬 PostgreSQL 엔진에서 실제 마이그레이션을 적용한다. Supabase 역할과 인증 결과만 테스트에서 대체한다.
- 검사 범위는 초대 제한, 중복 ID, 서재 등록, 동일 기록 재시도, 저장 실패 시 진도 유지, 완독, 날짜별 집계, 다른 계정과 비회원의 접근 차단이다.
- `npm run typecheck`와 `npm run build`로 Next.js 프로젝트를 확인한다.
- 실제 Google 로그인과 Vercel 배포, Supabase의 기기 간 세션은 대상 프로젝트에서 따로 검증한다. 외부 도서 검색, 공개 피드, 노트 기능 및 UX08의 전체·개별 기기 관리는 이번 구현 범위 밖이다.

## AI 활용 기록

AI가 승인한 통합 시안을 기반으로 첫 실제 데이터 경로, 마이그레이션, 권한 및 저장 검증을 작성했다. 배포 전에는 대상 프로젝트의 초대 계정 두 개로 저장과 읽기 경계를 다시 검증한다.

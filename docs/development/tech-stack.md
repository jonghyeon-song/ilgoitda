# 반응형 웹 MVP 기술 스택 결정

- 상태 · 확정
- 적용 범위 · 초대 테스트용 반응형 웹
- 기준 · [MVP 범위](../product/mvp-scope.md), [8주 계획](roadmap.md), [첫 독서 기록 통합 시안](../design/integrated-reading-flow/README.md)

## 결정

| 영역 | 선택 | 근거 |
| --- | --- | --- |
| 웹 화면과 서버 | Next.js App Router, TypeScript | 반응형 화면, 로그인 콜백, 서버에서 실행하는 데이터 변경을 한 프로젝트에서 관리한다. |
| 인증과 데이터 | Supabase Auth, PostgreSQL | Google 로그인을 사용한다. 계정·서재·독서 기록의 관계와 고유 제약, 기간 집계, 저장 트랜잭션을 Postgres에서 관리한다. |
| 배포 | Vercel | GitHub 작업 브랜치와 검토 배포를 연결할 수 있다. 개인 비상업 초대 테스트에 해당할 경우 Hobby의 사용 조건과 한도를 확인한다. |
| 화면 스타일 | CSS 변수와 공통 컴포넌트 | 통합 시안의 색상과 버튼, PC·모바일 내비게이션을 재사용한다. |

## 검토한 대안

- **React와 Firebase Auth·Firestore** — 관리형 인증과 실시간 문서 조회에 강점이 있다. 읽고잇다의 책·회차·관계·공개 범위와 기간 집계는 조회 목적별 문서 구조 설계 부담이 있어 Postgres를 선택했다.
- **Django와 PostgreSQL** — 관계형 데이터와 내장 운영 화면에 강점이 있다. 이번 범위는 사용자용 핵심 흐름이 우선이므로 화면과 서버에서 TypeScript를 함께 쓰는 구성을 택했다.

## 첫 구현과 검증 기준

1. Google 로그인과 초대 제한을 서버 및 데이터베이스에서 확인한다.
2. 고유 ID·닉네임 설정 → 책 직접 등록 → 첫 독서 기록 저장 → 개인 통계를 실제 저장소로 연결한다. 기록과 진도는 같은 트랜잭션에서 저장하고 동일 요청이 재시도돼도 중복 기록을 막는다.
3. 두 계정으로 서재와 기록의 접근 경계를 검증한다. 공개 피드는 공개 정책을 별도로 검증한 뒤 연결한다.
4. 현재·전체 기기 로그아웃과 탈퇴의 세부 동작은 후속 구현에서 검증한다. 이미 발급된 접근 토큰의 만료와 실제 세션 해제 시점은 별도 설계 항목이다.

반응형 웹을 먼저 검증한다. 설치형 웹앱과 별도 동의가 필요한 웹 푸시는 후속 단계다. 실제 인증과 배포에는 승인된 서비스 프로젝트 및 Google OAuth 설정이 필요하다.

- [Next.js 설치 및 App Router](https://nextjs.org/docs/app/getting-started/installation)
- [Supabase Google 로그인](https://supabase.com/docs/guides/auth/social-sign-in/auth-google), [DB 행 단위 권한](https://supabase.com/docs/guides/database/postgres/row-level-security), [로그아웃 동작](https://supabase.com/docs/guides/auth/signout)
- [Vercel 요금제](https://vercel.com/docs/plans), [Supabase 프로젝트 일시 중지](https://supabase.com/docs/guides/platform/free-project-pausing)

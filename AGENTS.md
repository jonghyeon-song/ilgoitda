# 읽고잇다 (read-and-connect) — Project instructions

## Project context

- 읽고잇다는 개인 독서 기록, 소셜 교류, 독서 습관 형성을 동등하게 추구하는 반응형 웹 서비스다.
- 현재는 기획 단계다. [Product Vision](docs/product/vision.md)을 제품 의사결정의 기준으로 사용한다.

## Workflow

- 기획, 요구사항, 설계 문서를 구분하고 확정 사항과 제안을 명시한다.
- 요구사항이 확정되지 않은 기능이나 기술 스택을 임의로 구현하지 않는다.
- 기능 변경 시 관련 설계, 테스트 및 문서를 함께 갱신한다.
- AI 활용 결과는 사람이 검증할 수 있도록 선택 근거, 테스트 결과, 알려진 제한을 기록한다.
- 공개 저장소에 개인 데이터, 비밀번호, 토큰, API 키, 실제 사용자의 비공개 기록을 포함하지 않는다.
- 사용자 데이터의 공개 범위와 권한은 서버 측에서 검증하는 방향으로 설계한다.
- 배포 및 외부 연동에서 공식 API와 허용되는 사용 범위를 우선 검토한다.

## Git & GitHub

- 이 프로젝트의 GitHub 작업에는 `jonghyeon-song` 계정만 사용한다.
- 커밋 작성자 이름은 GitHub 계정명과 동일한 `jonghyeon-song`으로 설정한다.
- 커밋 이메일은 개인 이메일 대신 `64883882+jonghyeon-song@users.noreply.github.com`을 사용한다.
- 커밋 및 푸시 전 작성자 설정과 대상 저장소(`jonghyeon-song/read-and-connect`)를 확인한다.

## UX 화면 설계

- UX02부터 인터뷰 한 회차의 관련 화면을 하나의 Issue, 작업 브랜치, PR으로 관리하고 Squash Merge로 main에 한 커밋을 남긴다.
- GitHub에서 병합 시 프로필 표시명이 작성자로 들어갈 수 있다. PR 검토 후 로컬에서 스쿼시 커밋을 만들고 작성자 이름과 이메일을 확인한 뒤 main에 반영한다. PR과 Issue의 종료 상태도 확인한다.
- Issue와 PR 제목은 한국어로 작성한다(예: `[UX02] 독서 시작 및 기록 화면 설계`). 브랜치는 `design/ux02-reading`, 최종 커밋은 `design(ux02): define reading session and logging flow`처럼 영어로 작성한다. PR에 Issue를 연결한다.
- `docs/design/uxNN-topic/`에 한국어 README.md, 예시 데이터로 독립 실행 가능한 prototype.html, screenshots/를 함께 둔다. 공통 자산은 docs/design/assets/에 둔다.
- README는 개요(날짜·버전·상태), 설계 목적, 화면 미리보기, 인터뷰 결과(질문·결정·근거), 화면 동작(전환·예외), 프로토타입 실행법, 검증 결과, AI 활용 기록, 한계 및 후속 작업 순으로 작성한다.
- 확정 화면별로 PC와 모바일 이미지를 `<screen>-desktop.png`, `<screen>-mobile.png`로 저장한다. 검증 환경·시나리오·기대값·실제 결과와 미검증 항목을 구분한다.
- docs/design/README.md의 진행 현황과 관련 요구사항 링크를 갱신한다. 제안과 확정 사항을 구분하고 PR에서 시안, 이미지, 링크와 검증 기록을 검토한다.

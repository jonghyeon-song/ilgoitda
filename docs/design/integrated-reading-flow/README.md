# 첫 독서 기록 통합 시안

## 개요

2026-12-27 · v1.0 · 통합 시안 승인 · [제품 요구사항](../../product/requirements.md) · [MVP 범위](../../product/mvp-scope.md)

## 설계 목적

회차별 시안의 핵심 경로를 이어 새 사용자가 가입한 뒤 책을 담고, 첫 독서 기록을 저장한 뒤 개인 통계에서 확인할 수 있도록 한다. PC와 모바일에서 같은 메뉴 이름과 녹색 기본 버튼을 사용한다.

## 화면 미리보기

| 화면 | PC | 모바일 |
| --- | --- | --- |
| 로그인 첫 화면 | <img src="screenshots/welcome-desktop.png" width="450" alt="로그인 첫 화면 PC"> | <img src="screenshots/welcome-mobile.png" width="175" alt="로그인 첫 화면 모바일"> |
| 프로필 만들기 | <img src="screenshots/signup-desktop.png" width="450" alt="프로필 만들기 PC"> | <img src="screenshots/signup-mobile.png" width="175" alt="프로필 만들기 모바일"> |
| 가입 직후 빈 홈 | <img src="screenshots/empty-home-desktop.png" width="450" alt="가입 직후 빈 홈 PC"> | <img src="screenshots/empty-home-mobile.png" width="175" alt="가입 직후 빈 홈 모바일"> |
| 도서 검색 | <img src="screenshots/search-desktop.png" width="450" alt="도서 검색 PC"> | <img src="screenshots/search-mobile.png" width="175" alt="도서 검색 모바일"> |
| 판본 확인 | <img src="screenshots/edition-desktop.png" width="450" alt="판본 확인 PC"> | <img src="screenshots/edition-mobile.png" width="175" alt="판본 확인 모바일"> |
| 서재 등록 후 책 상세 | <img src="screenshots/book-desktop.png" width="450" alt="서재 등록 후 책 상세 PC"> | <img src="screenshots/book-mobile.png" width="175" alt="서재 등록 후 책 상세 모바일"> |
| 독서 타이머 | <img src="screenshots/timer-desktop.png" width="450" alt="독서 타이머 PC"> | <img src="screenshots/timer-mobile.png" width="175" alt="독서 타이머 모바일"> |
| 독서 기록 입력 | <img src="screenshots/record-desktop.png" width="450" alt="독서 기록 입력 PC"> | <img src="screenshots/record-mobile.png" width="175" alt="독서 기록 입력 모바일"> |
| 저장 완료 | <img src="screenshots/saved-desktop.png" width="450" alt="저장 완료 PC"> | <img src="screenshots/saved-mobile.png" width="175" alt="저장 완료 모바일"> |
| 개인 독서 통계 | <img src="screenshots/stats-desktop.png" width="450" alt="개인 독서 통계 PC"> | <img src="screenshots/stats-mobile.png" width="175" alt="개인 독서 통계 모바일"> |
| 기록이 반영된 홈 | <img src="screenshots/home-desktop.png" width="450" alt="기록이 반영된 홈 PC"> | <img src="screenshots/home-mobile.png" width="175" alt="기록이 반영된 홈 모바일"> |

## 인터뷰와 검토 결과

| 적용 대상 | 결정 | 근거 |
| --- | --- | --- |
| [UX06 가입](../ux06-onboarding/README.md) | 예시 Google 로그인 후 ID·닉네임을 한 화면에서 입력하고 홈으로 이동한다. | 가입 직후 책을 고를 수 있다. |
| [UX01 서재](../ux01-shelf/README.md) | 책 검색 → 판본 확인 → 서재에 담기. 검색 결과가 없으면 직접 등록한다. | 어떤 판본을 담는지 확인한다. |
| [UX02 기록](../ux02-reading/README.md) | 타이머와 직접 기록을 제공한다. 시간 또는 진도 증가가 있어야 저장된다. | 독서 방식에 맞춰 기록할 수 있다. |
| [UX05 통계](../ux05-stats/README.md) | 저장한 같은 기록을 진도, 최근 독서, 주간·월간·연간 통계에 반영한다. | 첫 독서 기록이 어디에서 확인되는지 이해한다. |
| 통합 내비게이션 | 홈·내 서재·독서 통계는 PC 상단과 모바일 하단에 표시한다. 기본·보조 버튼의 스타일을 공유한다. | 화면 사이를 이동해도 메뉴 위치와 버튼 의미를 알아볼 수 있다. |

## 화면 동작

- 빈 홈에서 ‘책 담기’를 열고 ‘파친코’ 또는 ‘데미안’을 검색한다. 판본을 확인한 뒤 서재에 담으면 책 상세가 열린다.
- 책 상세에서 독서를 시작하거나 직접 기록한다. 타이머를 최소화하거나 일시정지해도 진행 중인 책으로 돌아올 수 있다. 새로고침 후에는 저장된 시작 시각과 경과 시간으로 복원한다.
- 독서를 저장하면 책 상세의 진도가 바뀌고 완료 안내에서 바로 개인 통계로 이동할 수 있다. 나만 보기 기록도 본인 통계에 합산한다. 공개 범위와 피드 표시 선택은 예시 저장값이다.
- 하단의 ‘예시 초기화’는 확인 후 이 시안의 브라우저 데이터를 초기화한다.

## 프로토타입 실행법

[HTML](prototype.html)을 Chrome에서 연다. 예시 표지와 스크립트가 포함된 한 파일이다. [비공개 검토 사이트](https://ilgoitda-reading-flow.smilingpike8.chatgpt.site)에서도 PC 및 모바일로 확인할 수 있다.

## 검증 결과

2026-12-27 macOS Chrome 헤드리스. PC 1200px, 모바일 390px와 320px에서 같은 브라우저 시나리오를 실행했다. PC와 390px에서 스크린샷을 저장했다.

| 시나리오 | 기대값 | 실제 결과 |
| --- | --- | --- |
| 가입과 ID 중복 | 중복 ID는 저장 차단, 정상 입력은 빈 홈 진입 | 세 폭에서 중복 후 정상 가입 확인 |
| 책 검색과 등록 | 검색 결과에서 판본을 확인하고 책 상세로 이동 | 파친코 1 추가 확인. 검색 실패에서 직접 등록도 확인 |
| 타이머 재방문 | 페이지를 다시 읽어도 진행 중 시간 유지, 일시정지와 최소화 동작 | 세 폭에서 복원·일시정지·최소화·복귀 확인 |
| 기록 입력과 개인 통계 | 새 기록의 시간·쪽수·독서일이 반영되고 새로고침 후에도 남음 | 22분·28쪽·1일, 나만 보기 기록을 확인. 홈과 책 상세의 진도도 일치 |
| 빈 기록과 직접 기록 | 시간과 읽은 페이지가 모두 없으면 저장되지 않음 | 빈 기록 거부 뒤 직접 기록 저장 확인 |
| 화면 폭 | 로그인, 홈과 통계가 가로로 넘치지 않음 | 세 폭에서 확인 |

## AI 활용 기록

AI가 UX01·UX02·UX05·UX06의 승인된 결정을 통합해 하나의 시연 경로를 구성했다. 공통 내비게이션과 버튼을 적용하고, 브라우저에서 같은 예시 기록이 화면을 넘어 일치하는지 검증했다.

## 한계 및 후속 작업

예시 인증과 도서 데이터이며, 기록은 현재 브라우저에 보관된다. 실제 Google 로그인, 서지 검색, 서버 권한, 피드 게시, 기기 간 동기화는 검증하지 않았다. 모바일 폭 검증은 실기기에서 앱 전환이나 화면 잠금을 시험한 결과와 구분한다. 통계는 이 경로에 필요한 요약과 기간 탐색을 다루며, 전체 UX05 기능은 해당 회차 시안에서 확인할 수 있다.

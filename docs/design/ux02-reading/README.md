# UX02 · 독서 시작과 기록

## 개요

2026-12-24 · v1.0 · 인터뷰 확정. 개발 중 검증 결과에 따라 수정할 수 있는 설계 기준이다. [요구사항 §3](../../product/requirements.md)과 [출시 범위](../../product/mvp-scope.md)를 함께 본다.

## 설계 목적

독서를 시작할 때는 책에 집중하고, 마칠 때는 시간이나 쪽수 하나만으로 기록을 남긴다. 이후 잘못된 기록을 바로잡을 수 있다.

## 화면 미리보기

| 화면 | PC · 1200px | 모바일 · 390px |
| --- | --- | --- |
| 책상세 | <img src="screenshots/book-desktop.png" width="460" alt="책상세 desktop"> | <img src="screenshots/book-mobile.png" width="175" alt="책상세 mobile"> |
| 전용타이머 | <img src="screenshots/timer-desktop.png" width="460" alt="전용타이머 desktop"> | <img src="screenshots/timer-mobile.png" width="175" alt="전용타이머 mobile"> |
| 일시정지 | <img src="screenshots/pause-desktop.png" width="460" alt="일시정지 desktop"> | <img src="screenshots/pause-mobile.png" width="175" alt="일시정지 mobile"> |
| 최소화 | <img src="screenshots/mini-desktop.png" width="460" alt="최소화 desktop"> | <img src="screenshots/mini-mobile.png" width="175" alt="최소화 mobile"> |
| 종료·저장 | <img src="screenshots/entry-desktop.png" width="460" alt="종료·저장 desktop"> | <img src="screenshots/entry-mobile.png" width="175" alt="종료·저장 mobile"> |
| 직접기록 | <img src="screenshots/manual-desktop.png" width="460" alt="직접기록 desktop"> | <img src="screenshots/manual-mobile.png" width="175" alt="직접기록 mobile"> |
| 주간이력 | <img src="screenshots/history-desktop.png" width="460" alt="주간이력 desktop"> | <img src="screenshots/history-mobile.png" width="175" alt="주간이력 mobile"> |
| 월간달력 | <img src="screenshots/month-desktop.png" width="460" alt="월간달력 desktop"> | <img src="screenshots/month-mobile.png" width="175" alt="월간달력 mobile"> |
| 내독서 | <img src="screenshots/detail-desktop.png" width="460" alt="내독서 desktop"> | <img src="screenshots/detail-mobile.png" width="175" alt="내독서 mobile"> |
| 수정 | <img src="screenshots/edit-desktop.png" width="460" alt="수정 desktop"> | <img src="screenshots/edit-mobile.png" width="175" alt="수정 mobile"> |
| 삭제확인 | <img src="screenshots/delete-desktop.png" width="460" alt="삭제확인 desktop"> | <img src="screenshots/delete-mobile.png" width="175" alt="삭제확인 mobile"> |
| 자동완독 | <img src="screenshots/finish-desktop.png" width="460" alt="자동완독 desktop"> | <img src="screenshots/finish-mobile.png" width="175" alt="자동완독 mobile"> |

## 인터뷰 결과

| 질문 | 결정 | 근거 |
| --- | --- | --- |
| Q1 시작 후 무엇을 보여줄까? | 전용 타이머와 하단 미니 타이머를 오간다. | 집중하다가 다른 화면을 볼 때도 측정을 이어간다. |
| Q2 쉬는 동안 무엇을 표시할까? | 독서 시간을 멈추고 휴식 경과를 별도로 표시한다. 최소화해도 직접 종료할 때까지 유지한다. | 쉬는 시간을 독서량에서 제외한다. |
| Q3 종료 후 무엇을 입력할까? | 시간과 날짜를 자동 입력하고 수정은 펼쳐서 한다. 현재 쪽으로 분량과 진도를 계산한다. | 시간만 저장하거나 쪽만 입력해 마칠 수 있다. |
| Q4 직접 기록은 어떻게 할까? | 오늘·어제·날짜 선택, 시·분과 현재 쪽을 제공한다. 미래 날짜는 제한한다. | 과거 활동을 보충할 때 현재 진도를 유지한다. |
| Q5 감상을 누구에게 보여줄까? | 선택 입력란을 항상 표시한다. 감상과 기록의 공개 범위는 같고 피드 게시는 별도다. | 저장 전에 공개 대상을 알 수 있다. |
| Q6 어디에서 수정할까? | 주간·월간 달력 아래 목록과 책별 내 독서에서 메뉴를 연다. 원측정값 보존, 위치만 정정, 삭제 확인을 지원한다. | 위치 정정을 읽은 분량에 중복 합산하지 않는다. |
| Q7 마지막 쪽을 저장하면? | 확인창 없이 자동 완독하고 결과를 보여준다. | 마지막 쪽을 입력한 뒤 같은 결정을 반복하지 않는다. |

## 화면 동작

- 독서 시작 → 일시정지 → 최소화 → 시간 누르기 → 재개 → 종료. 새로고침 후에는 책 상세에서 진행 중인 타이머를 다시 연다.
- 직접 기록과 타이머 종료 모두 시간 또는 현재 쪽이 필요하다. 일반 기록은 전체 공개와 피드 게시가 기본이다. 과거 기록은 게시만 해제한다. 나만 보기는 게시를 비활성화한다.
- 이력에서 책 제목을 누르면 책별 목록이 열린다. 수정·삭제 시 일별 합계와 진도를 다시 계산한다.
- 반응형 MVP의 [진도·통계 재계산 및 권한 기준](../../development/first-reading.md#기록-수정삭제의-재계산-기준)을 적용한다.

## 프로토타입

[HTML](prototype.html)을 내려받아 브라우저에서 열거나 [소유자용 사이트](https://ilgoitda-ux02-reading.smilingpike8.chatgpt.site)를 사용한다. 예시 책 파친코 1은 160/384쪽에서 시작한다.

## 검증 결과

| 환경과 절차 | 기대값과 관찰 결과 |
| --- | --- |
| Chrome에서 타이머 시작·정지·복귀 후 종료, 384쪽 저장 | 확인창 없이 완독 화면으로 이동했고 진도는 384쪽이었다. |
| Chrome에서 직접 기록으로 384쪽 저장 | 동일하게 자동 완독됐다. |
| 인터뷰 중 Chrome에서 160쪽을 170쪽으로 수정한 뒤 위치 정정, 해당 기록 삭제 | 일별 합계가 42쪽에서 52쪽, 정정 후 30쪽으로 변경됐다. 원측정값이 유지됐고 삭제 후 해당 책은 148쪽으로 복귀했다. |
| 독립 HTML을 Chrome 1200px·390px에서 실행 | 12개 상태를 두 크기로 캡처했다. |

## AI 활용 기록

AI가 시안과 선택지를 제시하고 개발자가 결정했다. Q4는 현재 쪽만 입력하는 안을, Q7은 확인 없이 자동 완독하는 안을 선택했다. AI가 결정에 맞춰 시안과 관련 문서를 갱신했다.

## 한계 및 후속 작업

브라우저 로컬 예시이며 실제 게시, 서버 권한, 기기 간 동기화, 장기 보존은 검증하지 않았다. 복잡한 과거 기록 재계산과 실제 모바일 기기 테스트가 남아 있다. 축하 카드 이미지 저장과 재독 세부 화면은 이번 시안 범위 밖이다.

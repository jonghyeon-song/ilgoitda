# UX05 개인 독서 통계

## 개요

2026-12-27 · v1.0 · 인터뷰 12문항 확정 · [요구사항 6절](../../product/requirements.md#6-통계와-습관) · [출시 범위](../../product/mvp-scope.md)

## 설계 목적

독서일을 먼저 보여주고, 날짜별 기록과 완독한 책을 통해 스스로 독서 습관을 돌아볼 수 있도록 한다. 화면 설계 승인은 출시 시점과 구분한다.

## 화면 미리보기

| 화면 | PC | 모바일 |
| --- | --- | --- |
| 주간 통계 | <img src="screenshots/weekly-desktop.png" width="460" alt="주간 통계 desktop"> | <img src="screenshots/weekly-mobile.png" width="175" alt="주간 통계 mobile"> |
| 월간 통계 | <img src="screenshots/monthly-desktop.png" width="460" alt="월간 통계 desktop"> | <img src="screenshots/monthly-mobile.png" width="175" alt="월간 통계 mobile"> |
| 연간 통계 | <img src="screenshots/yearly-desktop.png" width="460" alt="연간 통계 desktop"> | <img src="screenshots/yearly-mobile.png" width="175" alt="연간 통계 mobile"> |
| 책별 이력 | <img src="screenshots/history-desktop.png" width="460" alt="책별 이력 desktop"> | <img src="screenshots/history-mobile.png" width="175" alt="책별 이력 mobile"> |
| 올해 완독 목록 | <img src="screenshots/books-desktop.png" width="460" alt="올해 완독 목록 desktop"> | <img src="screenshots/books-mobile.png" width="175" alt="올해 완독 목록 mobile"> |
| 이정표 | <img src="screenshots/joy-desktop.png" width="460" alt="이정표 desktop"> | <img src="screenshots/joy-mobile.png" width="175" alt="이정표 mobile"> |
| 공유 미리보기 | <img src="screenshots/share-desktop.png" width="460" alt="공유 미리보기 desktop"> | <img src="screenshots/share-mobile.png" width="175" alt="공유 미리보기 mobile"> |
| 첫 방문 | <img src="screenshots/new-desktop.png" width="460" alt="첫 방문 desktop"> | <img src="screenshots/new-mobile.png" width="175" alt="첫 방문 mobile"> |
| 빈 기간 | <img src="screenshots/gap-desktop.png" width="460" alt="빈 기간 desktop"> | <img src="screenshots/gap-mobile.png" width="175" alt="빈 기간 mobile"> |
| 쪽수 미입력 | <img src="screenshots/partial-desktop.png" width="460" alt="쪽수 미입력 desktop"> | <img src="screenshots/partial-mobile.png" width="175" alt="쪽수 미입력 mobile"> |

## 인터뷰 결과

| 질문 | 결정 | 근거 |
| --- | --- | --- |
| 1. 첫 화면은? | 주간 독서일 강조 | 한 주의 습관을 바로 확인한다. |
| 2. 기록을 어떻게 비교할까? | 주간 요일 표시, 월간 일별 시간, 연간 월별 독서일. 기간 탐색과 지표 전환, 직전 기간 비교 | 같은 기간의 변화를 파악한다. |
| 3. 날짜를 누르면? | 히트맵 아래 합계와 책 목록, 책별 이력 연결 | 여러 날을 연달아 살핀다. |
| 4. 연속 기록은? | 현재와 역대 최장 일수를 나란히 표시 | 실패 경고 없이 꾸준함을 확인한다. |
| 5. 주간 목표가 필요한가? | 설정·달성률·관련 리마인더 제외 | 전주 비교로 충분하다. |
| 6. 연간 목표는? | 목표 대신 올해 완독 권수와 최근 표지 최대 5개 | 읽은 책을 돌아본다. 공개 프로필에는 공개 실적만 남긴다. |
| 7. 친구 비교는? | 제외 | [UX04](../ux04-feed/README.md)의 피드와 공개 프로필에서 교류한다. |
| 8. 이정표는? | 첫 기록·첫 완독·누적 완독과 독서일에 한 번씩 축하 | 배지를 관리할 부담을 줄인다. |
| 9. 외부 공유는? | 미리보기 후 1080×1920 PNG 저장 또는 기기 공유 | 공개할 내용을 먼저 확인한다. |
| 10. 일평균은? | 제외하고 네 항목 유지 | 분모에 따른 혼동을 줄인다. |
| 11. 빈 화면은? | 첫 방문과 빈 기간을 구분 | 기록 시작 또는 최근 기록 이동을 안내한다. |
| 12. 배치는? | PC 두 열, 모바일 한 열 | 작은 화면에서도 탭을 추가하지 않고 읽을 수 있다. |

## 화면 동작

- PC 왼쪽은 기간별 통계, 오른쪽은 히트맵과 연속일이다. 모바일은 통계, 히트맵, 연속일 순이다. 올해 완독한 책은 양쪽 모두 마지막에 둔다.
- 화살표로 이동하고 기간 제목으로 현재로 돌아온다. 월간·연간은 그래프 지표를 바꿀 수 있다. 직전 기간이 비면 비교를 숨긴다.
- 히트맵은 PC 1년, 모바일 3개월 단위다. 최근 독서일을 선택하고 빈 날짜도 조회한다. 오늘 읽기 전에는 어제까지의 연속 기록을 유지한다.
- 올해 완독한 책이 없으면 목록을 숨긴다. 비공개 기록을 포함한 통계 이미지는 미리보기에서 안내한 뒤 직접 공유한다. 빈 기간에는 공유할 수 없다.

## 프로토타입 실행법

[HTML](prototype.html)을 Chrome에서 연다. [소유자용 사이트](https://ilgoitda-ux05-stats.smilingpike8.chatgpt.site)에서도 확인할 수 있다. 오른쪽 위 검토용 메뉴로 예시 상태를 바꾼다. 첫 기록 버튼의 [UX02](../ux02-reading/prototype.html) 연결은 저장소 폴더 구조를 유지해야 한다.

## 검증 결과

2026-12-27 · macOS Chrome 헤드리스 · PC 1200px, 모바일 390px · 2026-12-27 기준 예시

| 시나리오 | 기대값 | 실제 결과 |
| --- | --- | --- |
| 주간·월간·연간 전환 | 독서일과 네 항목 갱신 | 두 폭에서 각각 4일·14일·128일 표시 |
| 히트맵과 책 선택 | 기간별 날짜 표시 및 이력 열기 | 361일·88일을 표시하고 이력 창이 열림 |
| 완독 목록·축하·공유 | 각 상태의 창 열기 | 두 폭에서 세 창 모두 확인 |
| 첫 방문·빈 주·일부 입력 | 안내 구분, 미입력과 0 구분 | 첫 기록 및 최근 기록 버튼, 쪽수 —와 완독 0권 표시 |
| 화면 폭 | 가로 넘침 없음 | 10개 상태 × 2개 폭에서 화면 이내 |

## AI 활용 기록

AI가 대안을 제시하고 승인된 결정을 예시 화면으로 제작했다. 주간·연간 목표와 친구 비교를 제외하는 과정에서 기획 및 요구사항을 대조하고 Chrome으로 화면을 검증했다.

## 한계 및 후속 작업

예시 데이터만 사용한다. 책별 이력과 완독 필터는 화면 예시다. 축하 메뉴는 반복 검토를 위해 매번 별도 예시로 연다. 실제 계정별 중복 방지, 서버 권한, 동기화, 자정 경계, 실기기 외부 공유는 미검증이다.

## 초대 MVP 적용

현재 앱에서는 PC에 최근 12개월의 독서 히트맵을, 모바일과 태블릿에 날짜가 표시되는 한 달 달력을 보여준다. 이전 달과 다음 달로 이동할 수 있다. 날짜를 선택하면 기간 요약을 유지하면서 그날의 합계와 기록을 확인할 수 있다. 올해 완독한 책은 연간 목표 없이 실제 완독 기록을 기준으로 최근순으로 표시한다. 표지 데이터가 없는 직접 등록 책도 제목·저자·완독일로 찾아볼 수 있다.

개인 통계의 히트맵 아래에는 전체 기록 기준 현재·역대 최장 연속 독서일을 나란히 표시한다. 기간별 기록에는 해당 기간 안에서 이어진 최장 일수를 표시한다. 오늘 독서일이 아직 없으면 어제까지의 연속 기록을 유지한다. [개발 및 검증 방법](../../development/first-reading.md#연속-독서일)

# UX08 독서 리마인더·계정 관리·탈퇴

## 개요

2026-12-27 · v1.0 · 인터뷰 8문항 확정 · [알림 요구사항](../../product/requirements.md#7-알림) · [계정 요구사항](../../product/requirements.md#8-공개-범위와-운영)

## 설계 목적

독서를 이어갈 시점을 안내하고, 사용자가 자신의 로그인 세션과 계정을 제어하도록 한다. 반응형 웹에서 먼저 제공하고 설치형 웹앱과 별도 동의가 필요한 웹 푸시로 확장하는 방향을 제품 문서에 기록했다.

## 화면 미리보기

| 화면 | PC | 모바일 |
| --- | --- | --- |
| 환경설정 | <img src="screenshots/settings-desktop.png" width="450" alt="환경설정 PC"> | <img src="screenshots/settings-mobile.png" width="175" alt="환경설정 모바일"> |
| 알림 설정 | <img src="screenshots/notifications-desktop.png" width="450" alt="알림 설정 PC"> | <img src="screenshots/notifications-mobile.png" width="175" alt="알림 설정 모바일"> |
| 리마인더 기본값 | <img src="screenshots/reminder-desktop.png" width="450" alt="리마인더 기본값 PC"> | <img src="screenshots/reminder-mobile.png" width="175" alt="리마인더 기본값 모바일"> |
| 요일과 시각 변경 | <img src="screenshots/schedule-desktop.png" width="450" alt="요일과 시각 변경 PC"> | <img src="screenshots/schedule-mobile.png" width="175" alt="요일과 시각 변경 모바일"> |
| 건너뛰기 예시 | <img src="screenshots/simulation-desktop.png" width="450" alt="건너뛰기 예시 PC"> | <img src="screenshots/simulation-mobile.png" width="175" alt="건너뛰기 예시 모바일"> |
| 알림함 | <img src="screenshots/inbox-desktop.png" width="450" alt="알림함 PC"> | <img src="screenshots/inbox-mobile.png" width="175" alt="알림함 모바일"> |
| 책 상세 연결 | <img src="screenshots/book-desktop.png" width="450" alt="책 상세 연결 PC"> | <img src="screenshots/book-mobile.png" width="175" alt="책 상세 연결 모바일"> |
| 내 서재 연결 | <img src="screenshots/shelf-desktop.png" width="450" alt="내 서재 연결 PC"> | <img src="screenshots/shelf-mobile.png" width="175" alt="내 서재 연결 모바일"> |
| 계정 관리 | <img src="screenshots/account-desktop.png" width="450" alt="계정 관리 PC"> | <img src="screenshots/account-mobile.png" width="175" alt="계정 관리 모바일"> |
| 로그인 기기 | <img src="screenshots/devices-desktop.png" width="450" alt="로그인 기기 PC"> | <img src="screenshots/devices-mobile.png" width="175" alt="로그인 기기 모바일"> |
| 전체 로그아웃 확인 | <img src="screenshots/all-desktop.png" width="450" alt="전체 로그아웃 확인 PC"> | <img src="screenshots/all-mobile.png" width="175" alt="전체 로그아웃 확인 모바일"> |
| 탈퇴 영향 안내 | <img src="screenshots/withdrawal-desktop.png" width="450" alt="탈퇴 영향 안내 PC"> | <img src="screenshots/withdrawal-mobile.png" width="175" alt="탈퇴 영향 안내 모바일"> |
| Google 재인증 | <img src="screenshots/reauth-desktop.png" width="450" alt="Google 재인증 PC"> | <img src="screenshots/reauth-mobile.png" width="175" alt="Google 재인증 모바일"> |
| 탈퇴 최종 확인 | <img src="screenshots/withdrawal-confirm-desktop.png" width="450" alt="탈퇴 최종 확인 PC"> | <img src="screenshots/withdrawal-confirm-mobile.png" width="175" alt="탈퇴 최종 확인 모바일"> |
| 탈퇴 완료 | <img src="screenshots/complete-desktop.png" width="450" alt="탈퇴 완료 PC"> | <img src="screenshots/complete-mobile.png" width="175" alt="탈퇴 완료 모바일"> |
| 로그인 첫 화면 | <img src="screenshots/login-desktop.png" width="450" alt="로그인 첫 화면 PC"> | <img src="screenshots/login-mobile.png" width="175" alt="로그인 첫 화면 모바일"> |

## 인터뷰 결과

| 질문 | 결정 | 근거 |
| --- | --- | --- |
| 1. 진입점과 기본 상태 | 알림 설정에서 관리하며 기본으로 켠다. 사용자가 바로 끌 수 있다. | 관리 위치를 알림 설정에 모은다. |
| 2. 기본 일정 | 매일 오후 9시. 요일과 시각을 바꾸고 하루 최대 한 번만 안내한다. 이미 기록했거나 타이머가 작동 중이면 건너뛴다. | 주말을 포함하면서 반복 안내를 줄인다. |
| 3. 어디에서 받나 | 초기는 서비스 내 알림함으로 제공한다. 별도 동의 기반 웹 푸시는 설치형 웹앱으로 발전하는 후속 단계에서 제공한다. | 현재 단계는 서비스 내 알림 흐름에 집중한다. |
| 4. 알림을 누르면 | 읽는 중인 책 상세를 연다. 읽는 중인 책이 없으면 내 서재를 연다. 타이머는 독서 시작을 눌러야 시작한다. | 바로 책에 도달하면서 시작 시점은 직접 선택한다. |
| 5. 로그인 기기 | 기기·브라우저·마지막 사용 시각을 보여주고 현재 기기를 표시한다. 다른 기기는 하나씩 로그아웃한다. | 필요 없는 접속만 정리할 수 있다. |
| 6. 로그아웃 범위 | 로그아웃은 현재 기기만 종료한다. 모든 기기 로그아웃은 범위를 설명하고 확인한 후 현재 기기를 포함해 종료한다. | 종료 범위를 실행 전에 알 수 있다. |
| 7. 탈퇴 순서 | 삭제 영향 안내 → Google 재인증 → 최종 확인 순서다. 최종 확인을 눌러야 탈퇴를 진행한다. | 삭제 내용을 먼저 이해하고 본인 확인을 거친다. |
| 8. 탈퇴 완료 | 완료 화면을 보여주고 ‘첫 화면으로’를 누르면 로그인 화면으로 이동한다. | 탈퇴 결과를 확인한 뒤 이동할 수 있다. |

## 화면 동작

- 초기 일정은 매일 21시다. 하루 중 이미 알림을 남겼거나 발송 조건에 맞지 않으면 알림함에 추가하지 않는다. 초기에서는 앱 내 리마인더를 켜도 웹 푸시가 켜지지 않는다.
- 예약 시각 시뮬레이션으로 이미 기록, 타이머 작동, 요일과 시각 불일치, 중복 여부를 확인한다. 읽을 책이 없는 경우 [내 서재 시안](../ux01-shelf/prototype.html)으로 연결된다.
- 다른 기기는 해당 접속만 종료한다. 모든 기기 종료는 취소할 수 있다. 현재 기기 종료 시 로그인 화면으로 돌아간다.
- 탈퇴 전 삭제되는 계정·프로필·서재·독서 기록·노트·독후감을 설명한다. 재인증만으로는 삭제되지 않으며 최종 동작 이후 완료 화면을 표시한다.

## 프로토타입 실행법

[HTML](prototype.html)을 Chrome에서 연다. UX01 내 서재 시안 연결은 저장소의 폴더 구조를 유지한다. [비공개 사이트](https://ilgoitda-ux08-account.smilingpike8.chatgpt.site)에서도 볼 수 있다. 환경설정의 알림 시뮬레이션에서 날짜와 시각, 독서 상태를 바꾸고 알림함을 열 수 있다.

## 검증 결과

2026-12-27 macOS Chrome 헤드리스, PC 1200px 및 모바일 390px.

| 시나리오 | 기대값 | 실제 결과 |
| --- | --- | --- |
| 기본값과 일정 변경 | 켜짐, 매일 21시. 하나 이상의 요일로 저장 | 두 폭에서 기본값, 변경 및 요일 미선택 차단 확인 |
| 시간·요일 불일치, 이미 기록, 진행 중 타이머, 반복 시도 | 안내를 조건에 맞게 건너뜀 | 두 폭에서 알림함 추가 조건과 하루 한 번 제한 확인 |
| 리마인더 클릭 | 상세 또는 서재 표시, 직접 시작 전 타이머 대기 | 두 폭에서 수동 시작과 빈 서재 연결 확인 |
| 개별·현재·모든 기기 종료 | 범위별 세션 정리와 일괄 확인 | 두 폭에서 개별 종료, 확인 취소, 현재만 종료, 전체 종료 확인 |
| 탈퇴와 복귀 | 재인증 후 최종 확인이 없으면 유지하고 완료 후 첫 화면으로 | 두 폭에서 재인증 후 취소, 최종 확인, 완료 화면, 로그인 복귀 확인 |
| 화면 배치 | 두 폭에서 주요 상태 표시 | PC·모바일 각 16개 상태 캡처 |

## AI 활용 기록

AI가 각 질문의 대안을 시각화하고 사용자가 선택했다. 승인한 동작을 단일 시안으로 정리하고 Chromium에서 조건과 화면 폭을 확인했다.

## 한계 및 후속 작업

알림 시각, 기기, Google 재인증, 삭제는 모두 예시다. 서버 스케줄링, 기기 시간대, 실제 인증과 세션 종료, 데이터 삭제·백업 정책, 설치형 웹앱, 웹 푸시의 실기기 동작은 검증하지 않았다. 시안 상태는 페이지를 다시 읽으면 초기화된다.

## 초대 MVP 적용

헤더의 계정 탈퇴에서 삭제 영향 안내, 같은 Google 계정으로 재인증, 최종 확인, 완료 화면 순서로 진행한다. 재인증을 취소하거나 다른 계정을 선택하면 삭제할 수 없다. 기기별 세션 화면과 리마인더는 후속 범위다. [개발 환경과 검증 범위](../../development/first-reading.md#계정-탈퇴)

앱 내 알림함과 독서 리마인더에는 기본 일정, 요일·시각 설정, 일일 생성 조건, 읽음 처리 및 책 상세·서재 이동을 적용한다. 생성은 앱이 보이는 동안 확인한다. [실제 구현 규칙과 검증 범위](../../development/reading-reminders.md)

# UX07 내 정보·프로필 편집·환경설정

## 개요

2026-12-27 · v1.0 · 인터뷰 11문항 확정 · [프로필 요구사항](../../product/requirements.md#1-가입과-프로필) · [환경설정 요구사항](../../product/requirements.md#8-공개-범위와-운영)

## 설계 목적

내 프로필과 독서 현황을 짧게 확인하고, 공개 정보와 자신의 설정을 관리한다. 통계의 세부 탐색은 UX05, 계정 관리와 독서 리마인더의 세부 흐름은 UX08에서 다룬다.

## 화면 미리보기

| 화면 | PC | 모바일 |
| --- | --- | --- |
| 내 정보 | <img src="screenshots/mine-desktop.png" width="450" alt="내 정보 PC"> | <img src="screenshots/mine-mobile.png" width="175" alt="내 정보 모바일"> |
| 프로필 편집 | <img src="screenshots/editor-desktop.png" width="450" alt="프로필 편집 PC"> | <img src="screenshots/editor-mobile.png" width="175" alt="프로필 편집 모바일"> |
| 저장 완료 | <img src="screenshots/saved-desktop.png" width="450" alt="저장 완료 PC"> | <img src="screenshots/saved-mobile.png" width="175" alt="저장 완료 모바일"> |
| 저장 전 나가기 | <img src="screenshots/discard-desktop.png" width="450" alt="저장 전 나가기 PC"> | <img src="screenshots/discard-mobile.png" width="175" alt="저장 전 나가기 모바일"> |
| 공개 프로필 | <img src="screenshots/public-desktop.png" width="450" alt="공개 프로필 PC"> | <img src="screenshots/public-mobile.png" width="175" alt="공개 프로필 모바일"> |
| 프로필 링크 | <img src="screenshots/share-desktop.png" width="450" alt="프로필 링크 PC"> | <img src="screenshots/share-mobile.png" width="175" alt="프로필 링크 모바일"> |
| 환경설정 | <img src="screenshots/settings-desktop.png" width="450" alt="환경설정 PC"> | <img src="screenshots/settings-mobile.png" width="175" alt="환경설정 모바일"> |
| 공개 범위 | <img src="screenshots/privacy-desktop.png" width="450" alt="공개 범위 PC"> | <img src="screenshots/privacy-mobile.png" width="175" alt="공개 범위 모바일"> |
| 숨긴 활동 | <img src="screenshots/hidden-desktop.png" width="450" alt="숨긴 활동 PC"> | <img src="screenshots/hidden-mobile.png" width="175" alt="숨긴 활동 모바일"> |
| 차단한 사용자 | <img src="screenshots/blocked-desktop.png" width="450" alt="차단한 사용자 PC"> | <img src="screenshots/blocked-mobile.png" width="175" alt="차단한 사용자 모바일"> |
| 차단 해제 | <img src="screenshots/unblocked-desktop.png" width="450" alt="차단 해제 PC"> | <img src="screenshots/unblocked-mobile.png" width="175" alt="차단 해제 모바일"> |
| 소셜 알림 | <img src="screenshots/alerts-desktop.png" width="450" alt="소셜 알림 PC"> | <img src="screenshots/alerts-mobile.png" width="175" alt="소셜 알림 모바일"> |
| 계정 관리 진입 | <img src="screenshots/account-desktop.png" width="450" alt="계정 관리 진입 PC"> | <img src="screenshots/account-mobile.png" width="175" alt="계정 관리 진입 모바일"> |
| 대표 도서 선택 | <img src="screenshots/book-picker-desktop.png" width="450" alt="대표 도서 선택 PC"> | <img src="screenshots/book-picker-mobile.png" width="175" alt="대표 도서 선택 모바일"> |
| 대표 도서 없는 프로필 | <img src="screenshots/public-empty-desktop.png" width="450" alt="대표 도서 없는 프로필 PC"> | <img src="screenshots/public-empty-mobile.png" width="175" alt="대표 도서 없는 프로필 모바일"> |

## 인터뷰 결과

| 질문 | 결정 | 근거 |
| --- | --- | --- |
| 1. 내 정보 첫 화면 | 프로필·편집을 먼저 배치하고 이번 주 독서일, 올해 완독 권수만 요약한다. 상세 통계는 UX05로 연결한다. | 기본 상태를 빠르게 확인한다. |
| 2. 프로필 편집 | 사진, 닉네임, 소개, 선호 장르를 한 화면에서 입력하고 함께 저장한다. | 함께 바꿀 때 화면 이동을 줄인다. |
| 3. 프로필 공개 정보 | 사진·소개·선호 장르는 입력한 항목만 공개한다. 편집 중 공개됨을 안내한다. | 사용자가 공개할 내용을 고를 수 있다. |
| 4. 대표 도서 | 내 서재의 공개 책 중 최대 3권을 선택해 프로필과 함께 저장한다. 선택이 없으면 영역을 숨긴다. | 공개 프로필 정보를 한곳에서 편집한다. |
| 5. 환경설정 구조 | 한 화면에서 공개 범위·관리, 알림, 계정으로 묶는다. | 목적별로 항목을 찾기 쉽다. |
| 6. 숨김·차단 해제 | 각 목록에서 버튼을 누르면 바로 해제한다. | 목록 안에서 간단하게 관리한다. |
| 7. 공개 범위 안내 | 프로필·책·독서 활동의 규칙과 편집 바로가기를 제공한다. | 변경 전에 영향을 확인한다. |
| 8. 소셜 알림 | 팔로우·친구 성립·박수 각각의 스위치만 둔다. | 어떤 알림이 켜져 있는지 한눈에 확인한다. |
| 9. 편집 중 나가기 | 변경이 있을 때만 계속 편집 또는 저장하지 않고 나가기를 확인한다. | 입력을 잃는 실수를 줄인다. |
| 10. 사용자 ID | 가입 후 고정하고 닉네임은 편집할 수 있다. | 이미 공유한 주소를 유지한다. |
| 11. 저장 후 이동 | 내 정보로 복귀하고 완료 안내와 갱신된 프로필을 보여준다. | 변경 결과를 바로 확인한다. |

## 화면 동작

- 프로필 편집에서 텍스트, 사진, 대표 도서를 임시로 변경하고 저장한다. 대표 도서는 공개 후보만 표시하고 넷째 선택을 막는다.
- 변경을 저장하면 내 정보로 돌아오고, 공개 프로필 미리보기도 갱신된다. 변경 없이 나가면 바로 복귀한다.
- 환경설정에서 [책 관리](../ux01-shelf/prototype.html#book-privacy)와 [독서 이력](../ux02-reading/prototype.html#reading-history)을 열 수 있다. 공개 범위는 각 화면에서 편집한다.
- 숨김과 차단을 즉시 해제한다. 숨김 해제는 되돌릴 수 있으며, 차단 해제 후 이전 팔로우는 복구하지 않는다.
- 소셜 알림은 세 종류를 각각 제어한다. 사용자 ID는 읽기 전용이다.

## 프로토타입 실행법

[HTML](prototype.html)을 Chrome에서 연다. 연결된 UX01·UX02·UX05 시안을 열려면 저장소 폴더 구조를 유지한다. [비공개 검토 사이트](https://ilgoitda-ux07-profile.smilingpike8.chatgpt.site)에서도 볼 수 있다.

## 검증 결과

2026-12-27 macOS Chrome 헤드리스, PC 1200px 및 모바일 390px.

| 시나리오 | 기대값 | 실제 결과 |
| --- | --- | --- |
| 저장 후 이동 | 내 정보에 갱신 내용과 완료 안내 표시 | 두 폭에서 닉네임 저장 후 복귀 확인 |
| 변경 여부별 뒤로 가기 | 변경이 있을 때만 확인 | 두 폭에서 즉시 복귀, 편집 계속, 변경 폐기 확인 |
| 대표 도서 | 3권 한도, 저장 전 미반영, 0권이면 숨김 | 두 폭에서 넷째 선택 차단과 공개 미리보기 확인 |
| 공개 정보 | 비운 항목 숨김 | 소개와 선호 장르를 비운 뒤 공개 프로필에서 숨김 확인 |
| 숨김과 차단 | 한 번 누르면 해제 | 두 폭에서 즉시 해제 및 숨김 되돌리기 확인 |
| 소셜 알림 | 3개 독립 스위치 | 팔로우만 꺼도 박수 설정이 유지됨 |
| 연결 화면 | UX01·UX02·UX05 진입 | 독립 HTML에서 책 관리, 독서 이력, 통계 화면 확인 |
| 반응형 | 가로 넘침 없이 화면 표시 | PC·모바일 각각 15개 상태 확인 및 이미지 저장 |

## AI 활용 기록

AI가 화면 대안을 제시하고 사용자가 선택했다. AI가 승인한 예시 화면을 정리하고 Chromium에서 흐름 및 가로 폭을 검증했다.

## 한계 및 후속 작업

예시 데이터로 동작한다. 실제 서버 권한, 알림 전송, 계정 관리, 대표 도서의 공개 범위 변경 동기화는 구현하지 않았다. 사진은 현재 페이지에서만 사용하고 다른 예시 변경은 같은 탭에서 유지한다. 공개 프로필 링크는 검토용 주소다. 실제 외부 공유는 검증하지 않았다.

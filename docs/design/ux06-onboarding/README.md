# UX06 로그인·회원가입·온보딩

## 개요

2026-12-27 · v1.0 · 인터뷰 10문항 확정 · [가입과 프로필 요구사항](../../product/requirements.md#1-가입과-프로필)

## 설계 목적

Google 로그인과 필수 프로필 입력을 거쳐 홈에 도달한다. 새 회원이 원하는 때에 첫 책을 담고 공개 프로필을 편집할 수 있게 한다.

## 화면 미리보기

| 화면 | PC | 모바일 |
| --- | --- | --- |
| 첫 화면 | <img src="screenshots/login-desktop.png" width="450" alt="첫 화면 PC"> | <img src="screenshots/login-mobile.png" width="175" alt="첫 화면 모바일"> |
| 연결 실패 | <img src="screenshots/failure-desktop.png" width="450" alt="연결 실패 PC"> | <img src="screenshots/failure-mobile.png" width="175" alt="연결 실패 모바일"> |
| 가입 정보 | <img src="screenshots/profile-desktop.png" width="450" alt="가입 정보 PC"> | <img src="screenshots/profile-mobile.png" width="175" alt="가입 정보 모바일"> |
| ID 중복 | <img src="screenshots/duplicate-desktop.png" width="450" alt="ID 중복 PC"> | <img src="screenshots/duplicate-mobile.png" width="175" alt="ID 중복 모바일"> |
| 작성 중 나가기 | <img src="screenshots/paused-desktop.png" width="450" alt="작성 중 나가기 PC"> | <img src="screenshots/paused-mobile.png" width="175" alt="작성 중 나가기 모바일"> |
| 로그인 만료 | <img src="screenshots/expiry-desktop.png" width="450" alt="로그인 만료 PC"> | <img src="screenshots/expiry-mobile.png" width="175" alt="로그인 만료 모바일"> |
| 같은 계정의 입력 복원 | <img src="screenshots/restored-desktop.png" width="450" alt="같은 계정의 입력 복원 PC"> | <img src="screenshots/restored-mobile.png" width="175" alt="같은 계정의 입력 복원 모바일"> |
| 다른 계정의 빈 입력란 | <img src="screenshots/switched-desktop.png" width="450" alt="다른 계정의 빈 입력란 PC"> | <img src="screenshots/switched-mobile.png" width="175" alt="다른 계정의 빈 입력란 모바일"> |
| 저장 직전 ID 중복 | <img src="screenshots/collision-desktop.png" width="450" alt="저장 직전 ID 중복 PC"> | <img src="screenshots/collision-mobile.png" width="175" alt="저장 직전 ID 중복 모바일"> |
| 빈 서재 홈 | <img src="screenshots/home-desktop.png" width="450" alt="빈 서재 홈 PC"> | <img src="screenshots/home-mobile.png" width="175" alt="빈 서재 홈 모바일"> |
| 활동 링크 복귀 | <img src="screenshots/activity-desktop.png" width="450" alt="활동 링크 복귀 PC"> | <img src="screenshots/activity-mobile.png" width="175" alt="활동 링크 복귀 모바일"> |
| 열 수 없는 링크 | <img src="screenshots/unavailable-desktop.png" width="450" alt="열 수 없는 링크 PC"> | <img src="screenshots/unavailable-mobile.png" width="175" alt="열 수 없는 링크 모바일"> |
| 프로필 편집 진입 | <img src="screenshots/edit-desktop.png" width="450" alt="프로필 편집 진입 PC"> | <img src="screenshots/edit-mobile.png" width="175" alt="프로필 편집 진입 모바일"> |

## 인터뷰 결과

| 질문 | 결정 | 근거 |
| --- | --- | --- |
| 1. 첫 진입 | 한 줄 소개와 Google 시작 버튼 | 첫 화면에서 바로 로그인할 수 있다. |
| 2. 가입 정보 | 고유 ID와 중복 가능한 닉네임을 한 화면에서 입력 | 짧은 입력을 한 번에 마친다. |
| 3. 가입 완료 | 바로 홈으로 이동하고 빈 서재에 ‘책 담기’ 표시 | 첫 책 등록 시점을 사용자가 선택한다. |
| 4. ID 중복 안내 | 입력을 잠시 멈추면 입력란 아래에 안내 | 가입을 진행하기 전에 ID를 고칠 수 있다. |
| 5. 로그인 실패·취소 | 연결 실패는 첫 화면에서 재시도, 직접 취소는 안내 없이 복귀 | 첫 화면에서 진행을 다시 선택한다. |
| 6. 첫 책 담기 | UX01 도서 검색으로 바로 이동 | 기존 판본 확인 및 직접 등록 흐름을 이용한다. |
| 7. 기존 회원의 링크 복귀 | 로그인 후 권한을 확인하고 원래 화면으로 돌아간다. 삭제되거나 접근할 수 없으면 안내와 홈 버튼을 제공한다. | 링크를 연 목적을 이어간다. |
| 8. 가입 재개 | 유효한 로그인과 같은 탭에서 작성하던 내용을 유지 | 중간에 나갔다 돌아와도 입력을 이어갈 수 있다. |
| 9. 선택 프로필 정보 | 가입 후 내 정보의 프로필 편집에서 사진·소개·선호 장르를 입력 | 가입에 필요한 입력을 줄인다. |
| 10. 로그인 만료 | 같은 탭에서 같은 계정으로 재로그인하면 복원한다. 다른 계정은 빈 입력란으로 시작한다. 저장 시 ID를 재검사한다. | 입력을 계정별로 구분하며 저장 직전 중복도 처리한다. |

## 화면 동작

- 새 회원은 Google 로그인 → 프로필 만들기 → 홈 순서로 이동한다. 기존 회원은 홈으로 이동하며, 서비스 내부 링크에서 로그인했다면 열람 권한을 확인한 뒤 해당 화면을 연다.
- ID 입력을 잠시 멈췄을 때와 저장할 때 중복을 확인한다. 저장 직전에 중복이면 ID를 다시 입력하도록 안내하고 닉네임을 유지한다.
- 같은 탭에서 같은 계정으로 재인증하면 작성 중인 ID와 닉네임을 복원한다. 다른 계정으로 넘어가면 입력을 비운다.
- 빈 서재의 ‘책 담기’는 UX01 도서 검색을 바로 연다. 판본 확인과 미검색 시 직접 등록은 UX01 흐름을 따른다.
- 내 정보에서 프로필 편집을 열 수 있다. 선택 정보 편집의 상세 설계는 UX07에서 다룬다.

## 프로토타입 실행법

[HTML](prototype.html)을 Chrome에서 연다. 도서 검색 연결을 체험하려면 저장소의 폴더 구조를 유지한다. [비공개 검토 사이트](https://ilgoitda-ux06-onboarding.smilingpike8.chatgpt.site)의 상단 메뉴에서도 예시 상황을 전환할 수 있다. 예시 ID `reader`는 이미 사용 중이다. `haru`를 입력하고 저장 직전 중복 체험을 켜면 저장 시에만 중복으로 처리된다.

## 검증 결과

2026-12-27 macOS Chrome 헤드리스, PC 1200px 및 모바일 390px. 두 폭에서 13개 상태를 캡처했다.

| 시나리오 | 기대값 | 실제 결과 |
| --- | --- | --- |
| 연결 실패 후 다시 시도·직접 취소 | 실패 안내 표시, 취소 후 안내 숨김 | 두 폭에서 확인 |
| 가입 재개 및 로그인 만료 | 같은 계정은 복원, 다른 계정은 빈 입력란 | 두 폭의 만료 및 복원 화면 확인. 1200px에서 같은 계정, 390px에서 다른 계정 동작을 확인했다. |
| 저장 직전 ID 중복 | 가입 저장 중단 및 ID 중복 안내 | 두 폭에서 확인 |
| 열람 가능·삭제·권한 없음 링크 | 활동 또는 안내 화면으로 이동 | 두 폭에서 확인 |
| 신규·기존 회원 홈 | 새 회원의 빈 서재 안내 표시, 기존 회원 홈 진입 | 두 폭에서 확인 |
| 도서 검색 링크 | UX01 검색 화면을 바로 열기 | 저장소의 UX01 화면 8 진입 확인 |
| 프로필 편집 | 내 정보에서 편집을 열고 소개를 표시 | 두 폭에서 확인 |

## AI 활용 기록

AI가 화면 대안을 만들고 사용자가 각 질문에서 선택했다. AI가 승인된 흐름을 프로토타입으로 정리하고 브라우저 검증 및 캡처를 진행했다.

## 한계 및 후속 작업

로그인은 예시 계정으로 동작한다. 실제 Google 인증, 서버 측 ID 고유성 및 권한 확인, 프로필 영구 저장은 미검증이다. 계정 전환과 중복 발생은 검토용으로 재현한다.

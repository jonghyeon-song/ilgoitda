# UX04 · 소셜 피드와 교류

## 개요

2026-12-27 · v1.0 · 인터뷰 승인 · [이슈 #11](https://github.com/jonghyeon-song/read-and-connect/issues/11)

[요구사항 5·7·8절](../../product/requirements.md)에서 다루는 화면이다. 구현 순서는 [MVP 범위](../../product/mvp-scope.md)를 따른다.

## 설계 목적

친구의 독서 활동을 보고 박수로 응원한 뒤 내 책으로 돌아간다. 독서 노트는 개인 공간에 남고 활동에 직접 쓴 한 줄 감상만 피드에 보인다.

## 화면 미리보기

| 화면 | PC · 1200px | 모바일 · 390px |
| --- | --- | --- |
| 홈 피드 | <img src="screenshots/feed-desktop.png" width="460" alt="홈 피드 desktop"> | <img src="screenshots/feed-mobile.png" width="175" alt="홈 피드 mobile"> |
| 묶음과 박수 | <img src="screenshots/group-desktop.png" width="460" alt="묶음과 박수 desktop"> | <img src="screenshots/group-mobile.png" width="175" alt="묶음과 박수 mobile"> |
| 친구 프로필 | <img src="screenshots/profile-desktop.png" width="460" alt="친구 프로필 desktop"> | <img src="screenshots/profile-mobile.png" width="175" alt="친구 프로필 mobile"> |
| 공개 서재 | <img src="screenshots/shelf-desktop.png" width="460" alt="공개 서재 desktop"> | <img src="screenshots/shelf-mobile.png" width="175" alt="공개 서재 mobile"> |
| 내 관계 | <img src="screenshots/connections-desktop.png" width="460" alt="내 관계 desktop"> | <img src="screenshots/connections-mobile.png" width="175" alt="내 관계 mobile"> |
| 팔로우 해제 | <img src="screenshots/unfollow-desktop.png" width="460" alt="팔로우 해제 desktop"> | <img src="screenshots/unfollow-mobile.png" width="175" alt="팔로우 해제 mobile"> |
| 최근 검색 | <img src="screenshots/search-desktop.png" width="460" alt="최근 검색 desktop"> | <img src="screenshots/search-mobile.png" width="175" alt="최근 검색 mobile"> |
| 도서 검색 | <img src="screenshots/books-desktop.png" width="460" alt="도서 검색 desktop"> | <img src="screenshots/books-mobile.png" width="175" alt="도서 검색 mobile"> |
| 사용자 검색 | <img src="screenshots/users-desktop.png" width="460" alt="사용자 검색 desktop"> | <img src="screenshots/users-mobile.png" width="175" alt="사용자 검색 mobile"> |
| 프로필 링크 | <img src="screenshots/share-desktop.png" width="460" alt="프로필 링크 desktop"> | <img src="screenshots/share-mobile.png" width="175" alt="프로필 링크 mobile"> |
| 활동 관리 | <img src="screenshots/actions-desktop.png" width="460" alt="활동 관리 desktop"> | <img src="screenshots/actions-mobile.png" width="175" alt="활동 관리 mobile"> |
| 내 기록 관리 | <img src="screenshots/mine-desktop.png" width="460" alt="내 기록 관리 desktop"> | <img src="screenshots/mine-mobile.png" width="175" alt="내 기록 관리 mobile"> |
| 신고 | <img src="screenshots/report-desktop.png" width="460" alt="신고 desktop"> | <img src="screenshots/report-mobile.png" width="175" alt="신고 mobile"> |
| 설정 | <img src="screenshots/settings-desktop.png" width="460" alt="설정 desktop"> | <img src="screenshots/settings-mobile.png" width="175" alt="설정 mobile"> |
| 알림 | <img src="screenshots/alerts-desktop.png" width="460" alt="알림 desktop"> | <img src="screenshots/alerts-mobile.png" width="175" alt="알림 mobile"> |
| 알림 설정 | <img src="screenshots/preferences-desktop.png" width="460" alt="알림 설정 desktop"> | <img src="screenshots/preferences-mobile.png" width="175" alt="알림 설정 mobile"> |

## 인터뷰 결과

| 질문 | 결정 | 근거 |
| --- | --- | --- |
| Q1 홈 | 내 활동과 팔로잉 활동을 최신순으로 표시하고 이어 읽기를 상단에 고정한다. | 스크롤 중에도 내 책을 다시 찾을 수 있다. |
| Q2 활동 묶음 | 같은 날 같은 사람이 읽은 같은 책의 기록을 합산한다. 가장 최근 감상만 표시하고 펼쳐서 이전 감상을 본다. | 반복 카드를 줄인다. |
| Q3 공유 글 | 내부 게시를 제외하고 [UX03 외부 공유](../ux03-notes/README.md)로 분리했다. | 노트의 공유 대상은 외부 서비스다. |
| Q4 반응 | 한 묶음에 한 번 박수를 보내거나 취소한다. 댓글은 제외한다. | 글을 쓰지 않고도 응원한다. |
| Q5 프로필 | 올해 공개한 독서 시간·독서일·완독 권수와 히트맵, 대표 도서, 공개 서재, 최근 활동을 보여준다. | 취향과 독서 습관을 살펴본다. UX05에서 연간 목표를 제외해 공개 요약에도 실제 기록만 유지한다. |
| Q6 관계 | 맞팔로우로 친구가 된다. 관계 목록은 본인만 열람한다. | 별도 수락 절차 없이 연결하고 관계 정보 노출을 줄인다. |
| Q7 탐색 | 도서·사용자 검색을 분리한다. 탭별 최근 검색어와 프로필 링크를 제공한다. | 필요한 대상에 바로 접근한다. |
| Q8 관리 | 활동 숨김, 차단, 신고를 제공하고 뮤트는 제외한다. | 활동 하나와 사용자 단위 조치를 구분한다. |
| Q9 알림 | 팔로우·친구 성립·박수만 서비스 안에서 알린다. | 알림 종류와 전달 경로를 제한한다. |

## 화면 동작

- 초대 MVP의 팔로우, 기록 공유, 홈 피드와 직접 링크의 동작은 [팔로우와 홈 피드 구현 기준](../../development/first-reading.md#팔로우와-홈-피드)을 따른다.

- 민지의 활동을 펼쳐 아침과 저녁의 기록을 확인한다. 이름을 누르면 프로필에서 날짜별 공개 독서 시간과 서재를 확인할 수 있다.
- 내 활동을 피드에서 내려도 기록과 통계는 유지된다. 삭제는 묶음의 개별 기록을 선택하고 확인한다.
- 설정에서 숨김과 차단을 해제한다. 차단 이전의 팔로우 관계는 복구하지 않는다.
- 종 아이콘에서 알림을 읽거나 유형별로 끈다. 박수는 같은 활동 단위로 묶고 해당 활동으로, 관계 알림은 프로필로 이동한다.

## 프로토타입 실행법

[HTML](prototype.html)을 내려받아 Chrome에서 열거나 [소유자용 사이트](https://ilgoitda-ux04-feed.smilingpike8.chatgpt.site)를 이용한다. 검색어와 알림 상태는 브라우저에 남는다. 활동과 관계 변경은 새로고침하면 예시 상태로 돌아간다.

## 검증 결과

| Chrome에서 확인한 시나리오 | 기대값과 관찰 결과 |
| --- | --- |
| 홈에서 박수 후 프로필에서 취소 | 두 화면 모두 3 → 4 → 3으로 돌아왔다. |
| 맞팔로우 후 해제 | 친구 목록과 친구 전용 카드가 함께 갱신됐다. |
| 숨김과 차단을 각각 해제 | 숨긴 카드는 복귀했고 차단 전 관계는 복구되지 않았다. |
| 내 활동을 내렸다가 복원한 뒤 저녁 기록 삭제 | 내리기 직후 두 기록 모두 남았다. 삭제 후 15분·10쪽이 남았다. |
| 모두 읽음과 팔로우 알림 끄기 후 새로고침 | 읽음과 설정이 유지됐다. 차단하거나 기록을 지우면 관련 예시 알림이 사라졌다. |

## AI 활용 기록

AI가 화면 대안을 제시하고 개발자가 선택했다. 외부 공유 의도를 확인한 뒤 내부 글 카드를 제거했다. 개발자가 댓글 제외를 결정해 활동·알림·운영 문서에 반영했다. AI가 승인한 배포 파일과 독립 HTML의 일치 여부를 확인하고 화면을 캡처했다.

## 한계 및 후속 작업

예시 데이터로 동작한다. 실제 신고 접수, 알림 전송, 서지 검색, 타이머 연결과 서버 권한 검증은 구현하지 않았다. 기기별 링크 공유와 실제 계정 간 차단·공개 범위 변경은 추가 검증이 필요하다.

## 초대 MVP 적용

홈과 공개 활동 상세에서 피드에 게시된 책·날짜 묶음에 박수를 보내거나 취소한다. 본인 활동에는 받은 박수 개수를 표시한다. 열람할 수 있는 게시 기록에 연결된 반응을 집계하며, 피드 공유와 팔로우 권한을 조회와 변경 시 다시 확인한다. [구현과 검증 방법](../../development/first-reading.md#활동-박수)

홈의 이어 읽기 카드를 피드 위에 고정한다. 최근 기록이 있는 미완독 내 책을 먼저 표시하고, 미완독 기록이 없으면 가장 최근에 등록한 미완독 내 책을 표시한다. 이어 읽기를 누르면 책 상세의 타이머와 저장된 마지막 위치가 열린다. 타이머는 책 화면의 독서 시작 또는 다시 시작을 눌러 조작한다. 공유 활동을 열어도 이어 읽기 대상은 바뀌지 않는다.

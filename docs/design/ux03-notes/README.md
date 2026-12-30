# UX03 · 독서 노트

## 개요

2026-12-27 · v1.1 · 외부 공유로 변경 · [이슈 #12](https://github.com/jonghyeon-song/read-and-connect/issues/12)

[비공개 글쓰기와 내보내기 요구사항](../../product/requirements.md#4-비공개-글쓰기와-내보내기)을 화면으로 검토한 시안이다. 실제 출시 범위는 [MVP 계획](../../product/mvp-scope.md)을 따른다.

## 설계 목적

책을 읽다가 떠오른 생각을 적을 때는 바로 본문부터 쓴다. 나중에 같은 책의 글을 모아 독후감을 쓰고, 공유하고 싶은 부분만 따로 편집한다.

## 화면 미리보기

| 화면 | PC · 1200px | 모바일 · 390px |
| --- | --- | --- |
| 책별 목록 | <img src="screenshots/books-desktop.png" width="460" alt="책별 목록 desktop"> | <img src="screenshots/books-mobile.png" width="175" alt="책별 목록 mobile"> |
| 책 안의 노트 | <img src="screenshots/book-desktop.png" width="460" alt="책 안의 노트 desktop"> | <img src="screenshots/book-mobile.png" width="175" alt="책 안의 노트 mobile"> |
| 메모 | <img src="screenshots/memo-desktop.png" width="460" alt="메모 desktop"> | <img src="screenshots/memo-mobile.png" width="175" alt="메모 mobile"> |
| 인용 | <img src="screenshots/quote-desktop.png" width="460" alt="인용 desktop"> | <img src="screenshots/quote-mobile.png" width="175" alt="인용 mobile"> |
| 독후감과 참고 노트 | <img src="screenshots/review-desktop.png" width="460" alt="독후감과 참고 노트 desktop"> | <img src="screenshots/review-mobile.png" width="175" alt="독후감과 참고 노트 mobile"> |
| 서식 도구 | <img src="screenshots/format-desktop.png" width="460" alt="서식 도구 desktop"> | <img src="screenshots/format-mobile.png" width="175" alt="서식 도구 mobile"> |
| 통합 검색 | <img src="screenshots/search-desktop.png" width="460" alt="통합 검색 desktop"> | <img src="screenshots/search-mobile.png" width="175" alt="통합 검색 mobile"> |
| 책별 필터 | <img src="screenshots/filters-desktop.png" width="460" alt="책별 필터 desktop"> | <img src="screenshots/filters-mobile.png" width="175" alt="책별 필터 mobile"> |
| 노트 상세 | <img src="screenshots/detail-desktop.png" width="460" alt="노트 상세 desktop"> | <img src="screenshots/detail-mobile.png" width="175" alt="노트 상세 mobile"> |
| 수정 | <img src="screenshots/edit-desktop.png" width="460" alt="수정 desktop"> | <img src="screenshots/edit-mobile.png" width="175" alt="수정 mobile"> |
| 외부 공유 | <img src="screenshots/export-desktop.png" width="460" alt="외부 공유 desktop"> | <img src="screenshots/export-mobile.png" width="175" alt="외부 공유 mobile"> |

## 인터뷰 결과

| 질문 | 승인한 결정 | 선택 근거 |
| --- | --- | --- |
| Q1 목록 구성 | 책별 목록 하나만 제공한다. | 매번 보기를 선택하는 부담을 줄인다. |
| Q2 책 연결 | 모든 노트에 책과 회차를 연결한다. | 작성 도중 책을 다시 고르지 않고 재독 기록도 구분한다. |
| Q3 글 종류 | 기본은 메모다. 인용에는 내 생각을, 독후감에는 제목을 선택적으로 쓴다. | 짧은 생각을 남길 때 필요한 입력을 최소화한다. |
| Q4 편집기 | Aa로 서식을 펼치고 PC에서는 선택 영역에 도구를 띄운다. 임시 저장을 지원한다. | 글에 집중하면서 필요한 서식을 바로 적용한다. |
| Q5 찾기 | 통합 검색과 즐겨찾기를 앞에 두고 나머지 필터는 접는다. | 태그를 관리하지 않아도 글을 다시 찾는다. |
| Q6 관리 | 상세에서 수정하고 삭제 전 확인한다. | 실수로 원본이 삭제되는 일을 줄인다. |
| Q7 독후감 | 같은 회차의 메모와 인용을 펼쳐 필요한 항목만 넣는다. | 화면을 오가지 않고 생각을 정리한다. |
| Q8 공유 | 원하는 부분을 편집해 이미지 또는 텍스트로 내보낸다. | 원본은 개인 기록으로 남기고 공유할 곳은 사용자가 선택한다. |

## 화면 동작

- 책을 누르면 해당 책의 노트가 열린다. 노트가 없는 책은 첫 작성으로 이어진다. 글 종류를 바꿔도 작성 중 본문은 유지된다.
- 검색 결과는 책별로 묶는다. 즐겨찾기와 종류·기간 조건을 조합한다. 회차와 페이지순은 책 안에서만 제공한다.
- 외부 공유에서 이미지 미리보기, PNG 저장, 텍스트 복사, TXT·MD 저장을 제공한다. 기기가 지원하면 공유 메뉴도 표시한다. 긴 글은 일부를 선택하거나 텍스트로 저장한다.

## 프로토타입

[HTML 내려받기](prototype.html) 후 브라우저에서 열거나 [소유자 전용 사이트](https://ilgoitda-ux03-notes.smilingpike8.chatgpt.site)를 사용한다. 파친코 1 → 독후감 쓰기 → 본문에 넣기 → 노트 저장 → 글 상세 → 외부 공유 순으로 체험한다. 두 환경의 저장 데이터는 공유되지 않는다.

## 검증 결과

- Chrome에서 즐겨찾기 예시 두 건을 조회하고 메모를 독후감에 넣어 저장했다. 독후감으로 등록되고 편집 후에도 목록에 남았다.
- Chrome에서 내보낼 내용을 수정한 뒤 PNG 생성과 TXT·MD 파일 내용을 확인했다. 원본이 유지되고 긴 글에서는 이미지 저장이 비활성화됐다.
- 독립 HTML을 1200px와 390px로 열어 위 11개 상태를 캡처했다.

## AI 활용 기록

개발자가 책별 목록, 책 연결, 메모 기본값, 필요할 때 펼치는 편집기를 선택했다. AI가 Q5–Q8의 세부 구성을 설계하고 시안을 제작했다. 개발자가 통합 시안을 승인한 뒤 UX04에서 공유 목적을 외부 서비스로 명확히 했다. 이에 따라 Q8을 수정했다.

## 한계 및 후속 작업

합성 예시와 브라우저 저장소를 사용한다. 기기별 공유 메뉴와 다운로드, 서버 권한 검사, 기기 간 동기화는 구현하지 않았다. 읽은 위치는 쪽수만 시연한다. 장·진행률 입력, 실제 모바일 키보드와 편집 도구의 위치, 브라우저별 편집 호환성은 추가 검증이 필요하다.

## 초대 MVP 적용

책 상세에 책별 텍스트 메모 목록과 작성 폼을 제공한다. 노트 상세에서 원문을 확인하고 수정하며, 삭제 전에는 영구 삭제를 확인한다. 책이나 독서 활동을 공유해도 노트 원본은 소유자만 열람한다. 읽기 회차 연결은 재독 구현 시 적용한다. 구현과 검증 범위는 [MVP 개발 문서](../../development/first-reading.md#비공개-독서-노트)에 기록한다.

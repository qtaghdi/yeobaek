<picture>
  <source media="(prefers-color-scheme: dark)" srcset="src/assets/brand/lockup-dark.svg">
  <img alt="여백" src="src/assets/brand/lockup-light.svg" height="64">
</picture>

직접 써본 기술 이야기부터, 만들다 막혔던 일과 시간이 지나 달라진 생각까지 씁니다.

[여백 읽기](https://qtaghdi.github.io/yeobaek/)

## 목차

현재 공개한 기술 글 109편을 사이트의 탐색 순서대로 정리했습니다.

### 프론트엔드

- 웹 플랫폼과 접근성
  - [클릭 이벤트는 어디까지 전달될까?](https://qtaghdi.github.io/yeobaek/browser/events/)
  - [버튼과 링크를 구분하는 이유](https://qtaghdi.github.io/yeobaek/accessibility/semantic-controls/)
  - [포커스 링은 왜 필요할까?](https://qtaghdi.github.io/yeobaek/accessibility/focus-ring/)
  - [tabindex와 키보드 이동 순서](https://qtaghdi.github.io/yeobaek/accessibility/tab-order/)
  - [모달이 닫히면 포커스는 어디로 가야 할까?](https://qtaghdi.github.io/yeobaek/accessibility/dialog-focus/)
  - [링크에 툴팁을 붙일 때 놓치기 쉬운 것](https://qtaghdi.github.io/yeobaek/accessibility/reference-tooltip/)
  - [비활성화와 접근성 상태](https://qtaghdi.github.io/yeobaek/accessibility/disabled-state/)
  - [localStorage와 sessionStorage의 차이](https://qtaghdi.github.io/yeobaek/browser/storage/)
  - [PDF를 확대해서 읽는데 왜 페이지가 넘어갈까요?](https://qtaghdi.github.io/yeobaek/accessibility/pdf-gestures-and-webviews/)
  - [팝업을 연 버튼이 화면 밖으로 나가면 어떻게 할까요?](https://qtaghdi.github.io/yeobaek/accessibility/anchored-popup-scroll-boundary/)
  - [마지막 페이지에서 다음 버튼이 꺼지면 포커스는 어디로 갈까요?](https://qtaghdi.github.io/yeobaek/accessibility/keyboard-focus-at-edges/)
  - [스크롤로 숨긴 장면에 왜 Tab 키가 들어갈까요?](https://qtaghdi.github.io/yeobaek/accessibility/scroll-scenes-and-inert/)
  - [언어를 바꿔도 읽던 위치를 유지할 수 있을까요?](https://qtaghdi.github.io/yeobaek/accessibility/locale-switch-restore-position/)
  - [메뉴 위에서 Escape를 누르면 모달도 닫혀야 할까요?](https://qtaghdi.github.io/yeobaek/accessibility/escape-in-nested-overlays/)
  - [저장 토스트가 보이는데 왜 읽히지 않을까요?](https://qtaghdi.github.io/yeobaek/accessibility/status-message-live-region/)
  - [활성화된 버튼의 글자는 언제부터 읽혀야 할까?](https://qtaghdi.github.io/yeobaek/accessibility/active-button-text-contrast/)
- CSS·텍스트·렌더링
  - [CSS를 덮어썼는데 적용되지 않는 이유](https://qtaghdi.github.io/yeobaek/css/cascade/)
  - [flex: 1인데 왜 화면 밖으로 넘어갈까?](https://qtaghdi.github.io/yeobaek/css/flex-overflow/)
  - [z-index가 9999여도 안 되는 이유](https://qtaghdi.github.io/yeobaek/css/stacking-context/)
  - [모바일에서 100vh가 어긋나는 이유](https://qtaghdi.github.io/yeobaek/css/viewport/)
  - [모달을 열 때 화면이 옆으로 밀리는 이유](https://qtaghdi.github.io/yeobaek/css/scrollbar/)
  - [한국어 줄바꿈을 다루는 방법](https://qtaghdi.github.io/yeobaek/css/text-wrap/)
  - [요소 크기와 글꼴의 변화를 관찰하기](https://qtaghdi.github.io/yeobaek/browser/layout-observation/)
  - [프론트엔드 렌더링은 언제, 어디에서 하는 것이 좋을까?](https://qtaghdi.github.io/yeobaek/css/rendering-strategies/)
  - [같은 랜딩인데 트랙패드와 터치에서 스크롤이 같아야 할까요?](https://qtaghdi.github.io/yeobaek/css/scroll-scene-input-policy/)
  - [연도를 빠르게 바꾸면 왜 이전 애니메이션이 새 화면을 건드릴까요?](https://qtaghdi.github.io/yeobaek/css/animation-cleanup-on-view-change/)
  - [첫 화면의 영상은 언제 내려받아야 할까요?](https://qtaghdi.github.io/yeobaek/css/defer-home-video/)
  - [표가 로딩될 때 왜 툴바가 옆으로 움직일까요?](https://qtaghdi.github.io/yeobaek/css/table-skeleton-and-scrollbar/)
  - [모바일에서 표를 카드로 바꾸면 열 제목은 어디로 갈까요?](https://qtaghdi.github.io/yeobaek/css/responsive-table-semantics/)
  - [표의 가려진 값을 펼치면 옆 열도 움직여야 할까요?](https://qtaghdi.github.io/yeobaek/css/stable-table-width-on-reveal/)
  - [이벤트를 연결하기 전에 영상 정보가 도착하면 어떻게 할까요?](https://qtaghdi.github.io/yeobaek/browser/media-metadata-before-hydration/)
- React와 상태·데이터
  - [TypeScript 타입은 런타임에도 안전할까?](https://qtaghdi.github.io/yeobaek/language/type-runtime/)
  - [상태를 바꿨는데 값이 그대로인 이유](https://qtaghdi.github.io/yeobaek/react/state-snapshot/)
  - [입력 상태는 누가 관리해야 할까?](https://qtaghdi.github.io/yeobaek/react/controlled-input/)
  - [useEffect는 언제 사용해야 할까?](https://qtaghdi.github.io/yeobaek/react/effects/)
  - [API 통신에 useEffect 쓰면 안됨?](https://qtaghdi.github.io/yeobaek/react/server-state/)
  - [상태는 어디에 두는 것이 좋을까?](https://qtaghdi.github.io/yeobaek/react/state-location/)
  - [서버 상태와 Query Key](https://qtaghdi.github.io/yeobaek/react/query-keys/)
  - [비동기 요청의 실패와 응답 순서](https://qtaghdi.github.io/yeobaek/language/async-requests/)
  - [프론트는 에러 전처리가 불가능할까?](https://qtaghdi.github.io/yeobaek/react/error-handling/)
  - [Auth가 쉽다는 당신에게](https://qtaghdi.github.io/yeobaek/react/auth-lifecycle/)
  - [같은 버튼을 두 번 눌렀을 때 요청은 몇 번 나가야 할까요?](https://qtaghdi.github.io/yeobaek/react/double-click-and-idempotency/)
  - [저장이 끝났는데도 왜 화면을 떠나면 안 될까요?](https://qtaghdi.github.io/yeobaek/react/save-and-leave-while-editing/)
  - [검색창이 비어 있는데 목록 요청이 한 번 더 나갑니다](https://qtaghdi.github.io/yeobaek/react/query-keys-and-first-render/)
  - [새로고침에 실패해도 읽던 메일은 남아야 합니다](https://qtaghdi.github.io/yeobaek/react/cached-inbox-refresh/)
  - [종료된 앱에서 결재 알림을 누르면 어디로 가야 할까요?](https://qtaghdi.github.io/yeobaek/react/notification-cold-start-routing/)
  - [일괄 작업 10건 중 2건만 실패했다면 어떻게 표시할까요?](https://qtaghdi.github.io/yeobaek/react/batch-actions-and-stale-responses/)
  - [영상의 마지막 재생 위치와 실제 시청 구간은 어떻게 다를까요?](https://qtaghdi.github.io/yeobaek/react/video-position-vs-watch-history/)
  - [표의 필터를 URL에 남기면 어떤 행동이 달라질까요?](https://qtaghdi.github.io/yeobaek/react/dashboard-filters-in-url/)
  - [저장 후 페이지를 바꿔 끼울 때 보고 있던 표는 어떻게 유지할까요?](https://qtaghdi.github.io/yeobaek/react/server-replace-body-restore-context/)
  - [모두 읽었는데 왜 읽지 않음 표시가 다시 붙을까요?](https://qtaghdi.github.io/yeobaek/react/unread-state-and-late-responses/)

### 디자인

- 컴포넌트와 디자인 시스템
  - [디자인 토큰은 왜 필요할까?](https://qtaghdi.github.io/yeobaek/design-system/tokens/)
  - [디자이너 없는 환경에서 디자인 시스템을 만든 이유](https://qtaghdi.github.io/yeobaek/design-system/why-design-system/)
  - [재사용 가능한 컴포넌트의 API](https://qtaghdi.github.io/yeobaek/design-system/component-api/)
  - [입력란에 아이콘을 추가해도 포커스가 유지되어야 하는 이유](https://qtaghdi.github.io/yeobaek/design-system/input-leading-icon/)
  - [공통 컴포넌트의 호환성과 변경](https://qtaghdi.github.io/yeobaek/design-system/compatibility/)
  - [Button 하나를 가져왔는데 왜 전체 CSS가 따라올까요?](https://qtaghdi.github.io/yeobaek/design-system/component-css-distribution/)
  - [같은 디자인 토큰을 SCSS와 TypeScript에서 어떻게 유지할까요?](https://qtaghdi.github.io/yeobaek/design-system/design-token-generated-outputs/)
  - [닫기 버튼을 눌렀는데 모달은 언제 사라져야 할까요?](https://qtaghdi.github.io/yeobaek/design-system/overlay-exit-lifecycle/)
  - [React 폼과 바닐라 폼의 오류 표시를 어떻게 맞출까요?](https://qtaghdi.github.io/yeobaek/design-system/react-and-vanilla-form-contract/)
  - [날짜 범위에서 종료일만 지우면 무엇이 남아야 할까요?](https://qtaghdi.github.io/yeobaek/design-system/partial-date-range/)
- 복합 인터랙션과 제품 UI
  - [왜 내 웹만 구릴까?](https://qtaghdi.github.io/yeobaek/design/visual-hierarchy/)
  - [로딩이 끝날 때 화면이 움직이는 이유](https://qtaghdi.github.io/yeobaek/design/loading-states/)
  - [로딩·성공·실패를 어떻게 보여줄까?](https://qtaghdi.github.io/yeobaek/design/feedback/)
  - [팀을 짜는 웹사이트 때문에 알고리즘을 다시 공부했습니다](https://qtaghdi.github.io/yeobaek/design/team-balance/)
  - [엑셀을 등록했는데 오류가 7페이지에 있다면](https://qtaghdi.github.io/yeobaek/design/spreadsheet-import-error-recovery/)
  - [요약이 없다는 말로 세 가지 상태를 설명할 수 있을까요?](https://qtaghdi.github.io/yeobaek/design/pending-empty-and-error/)
  - [복사 버튼의 성공 문구는 언제 보여줘야 할까요?](https://qtaghdi.github.io/yeobaek/design/clipboard-copy-feedback/)
  - [Figma에서 같은 화면을 한 줄에 놓는 법](https://qtaghdi.github.io/yeobaek/design/figma-align-screen-variants/)
  - [스토어 링크 옆에 QR이 필요한 순간은 언제일까요?](https://qtaghdi.github.io/yeobaek/design/download-page-device-handoff/)
  - [날짜를 숫자로 바꿨더니 검증이 사라졌습니다](https://qtaghdi.github.io/yeobaek/design/month-string-validation/)
  - [저장 실패 뒤에 작성하던 폼을 어떻게 돌려줄까요?](https://qtaghdi.github.io/yeobaek/design/server-fetch-form-recovery/)
  - [한도를 낮추기 전에 무엇이 바뀌는지 어떻게 보여줄까요?](https://qtaghdi.github.io/yeobaek/design/server-preview-limit-change/)

### 개발과 운영

- 아키텍처와 개발자 경험
  - [폴더 구조보다 중요한 모듈 경계](https://qtaghdi.github.io/yeobaek/architecture/module-boundaries/)
  - [모노레포가 필요한 상황](https://qtaghdi.github.io/yeobaek/architecture/monorepo/)
  - [여러 앱의 요청 처리를 어디까지 공통으로 묶을까요?](https://qtaghdi.github.io/yeobaek/architecture/shared-request-handling/)
  - [프로젝트 생성 CLI에서 어디까지 기본값으로 정할까요?](https://qtaghdi.github.io/yeobaek/architecture/scaffold-cli-defaults/)
- 검증·배포·운영
  - [테스트는 어떤 문제를 막아야 할까?](https://qtaghdi.github.io/yeobaek/architecture/testing/)
  - [빌드와 배포를 분리해서 생각하기](https://qtaghdi.github.io/yeobaek/architecture/delivery/)
  - [화면 비교 테스트의 기준 이미지는 어디에서 찍어야 할까요?](https://qtaghdi.github.io/yeobaek/architecture/visual-regression-baselines/)
  - [같은 앱에서 폰·태블릿 스토어 스크린샷을 어떻게 만들까요?](https://qtaghdi.github.io/yeobaek/architecture/store-screenshot-fixtures/)
  - [조건을 뒤집었는데도 테스트가 통과한다면](https://qtaghdi.github.io/yeobaek/architecture/mutation-testing-missing-assertions/)
  - [공통 패키지의 테스트가 초록색인데 소비 앱은 왜 깨질까요?](https://qtaghdi.github.io/yeobaek/architecture/shared-package-consumer-checks/)
  - [같은 화면을 찍었는데 날짜가 왜 달라질까요?](https://qtaghdi.github.io/yeobaek/architecture/fixed-time-for-browser-captures/)
  - [없는 경로가 왜 404 대신 500을 반환할까요?](https://qtaghdi.github.io/yeobaek/architecture/missing-route-500-vs-404/)
- 도구 연동과 파일 형식
  - [재생 위치가 40초면 Discord에는 무엇을 보내야 할까?](https://qtaghdi.github.io/yeobaek/integrations/apple-music-presence/)
  - [Word 드롭다운에서 항목 하나를 고르면 문서에는 뭐가 바뀔까?](https://qtaghdi.github.io/yeobaek/integrations/docx-dropdown-choice/)
  - [여러 후속 일정을 캘린더 파일 하나로 내보내기](https://qtaghdi.github.io/yeobaek/integrations/calendar-export-timezones/)
  - [화면 40개를 여러 블록으로 나눠도 읽는 순서를 지킬 수 있을까요?](https://qtaghdi.github.io/yeobaek/integrations/ordered-canvas-blocks/)
  - [문서와 Figma에서 같은 컴포넌트를 어디서 찾을까요?](https://qtaghdi.github.io/yeobaek/integrations/figma-docs-order-and-layout/)
  - [공지 메일에 Markdown을 넣으면 줄바꿈은 어디서 결정될까요?](https://qtaghdi.github.io/yeobaek/integrations/server-email-markdown-boundary/)

### 백엔드

- 데이터와 쓰기 요청
  - [사람과 AI가 같은 시트를 편집하면 누구의 변경을 남겨야 할까?](https://qtaghdi.github.io/yeobaek/backend/workbook-revisions/)
  - [같은 오류가 세 번 들어오면 세 건으로 세어야 할까?](https://qtaghdi.github.io/yeobaek/backend/error-grouping/)
  - [파일은 올렸는데 폼을 취소하면 어떻게 될까요?](https://qtaghdi.github.io/yeobaek/backend/temporary-uploads-and-cancel/)
  - [오류 메시지 하나로는 어느 입력칸을 고쳐야 할지 모릅니다](https://qtaghdi.github.io/yeobaek/backend/server-validation-field-errors/)
  - [요청이 막혔다면 몇 초 뒤에 다시 눌러야 할까요?](https://qtaghdi.github.io/yeobaek/backend/server-retry-after-remaining/)
  - [저장은 끝났는데 후속 정리에 실패하면 어떤 응답을 보내야 할까요?](https://qtaghdi.github.io/yeobaek/backend/server-success-and-followup-failure/)
  - [요약 생성만 실패했는데 변환부터 다시 해야 할까요?](https://qtaghdi.github.io/yeobaek/backend/server-retry-only-failed-stage/)
  - [목록을 생략한 요청과 빈 목록을 보낸 요청은 같을까요?](https://qtaghdi.github.io/yeobaek/backend/server-null-and-empty-input/)
  - [등록 시각이 같은 두 행은 어느 페이지에 나와야 할까요?](https://qtaghdi.github.io/yeobaek/backend/server-stable-paging-tiebreaker/)
  - [두 명이 동시에 권한을 내리면 마지막 관리자는 누가 지킬까요?](https://qtaghdi.github.io/yeobaek/backend/server-last-owner-concurrent-removal/)
  - [화면에서 본 검색 결과와 내려받은 CSV가 왜 다를까요?](https://qtaghdi.github.io/yeobaek/backend/server-filtered-table-and-csv/)
  - [DB가 롤백될 수 있는데 외부 시스템에 먼저 알려도 될까요?](https://qtaghdi.github.io/yeobaek/backend/server-after-commit-external-sync/)
  - [재시작 뒤 UTC 기록을 읽지 못하면 어떤 상태가 달라질까요?](https://qtaghdi.github.io/yeobaek/backend/restore-state-with-utc-timestamps/)
  - [목록에 건수를 붙일 때 한 행씩 다시 조회해야 할까요?](https://qtaghdi.github.io/yeobaek/backend/list-counts-with-batch-aggregation/)

### AI

- 개발을 돕는 에이전트
  - [CI가 통과했는데 리뷰 에이전트는 왜 기다리고 있을까?](https://qtaghdi.github.io/yeobaek/ai/review-ci-gating/)
- 영상 인식과 이벤트 처리
  - [카메라가 두 번 봤는데, 왜 한 번만 처리해야 할까요?](https://qtaghdi.github.io/yeobaek/ai/observations-and-single-pass/)
  - [늦게 도착한 관측이 최신 상태를 덮어쓰면 어떻게 될까요?](https://qtaghdi.github.io/yeobaek/ai/late-observations-and-session-state/)
  - [복원한 목록과 실시간 목록에 왜 같은 대상이 두 번 잡힐까요?](https://qtaghdi.github.io/yeobaek/ai/restored-and-live-observation-identity/)

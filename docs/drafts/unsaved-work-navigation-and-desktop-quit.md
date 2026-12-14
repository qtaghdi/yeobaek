# 저장하지 않은 입력은 화면 이동과 앱 종료에서 어떻게 지킬까요?

작성자 검토 보류. 공개적으로 검증 가능한 근거가 확보되기 전에는 공개 목차나 사이트에 추가하지 않습니다.

같은 미저장 입력이라도 앱 내부 이동과 브라우저 새로고침을 막는 경로는 다릅니다. 이 차이를 공개 API 문서와 재현 가능한 독립 예제로 확인한 뒤 글을 다시 검토합니다.

## 조사할 자료

- [React Router의 `useBlocker`](https://reactrouter.com/api/hooks/useBlocker)
- [MDN의 `beforeunload` 이벤트](https://developer.mozilla.org/en-US/docs/Web/API/Window/beforeunload_event)
- [Tauri의 창 닫기 요청](https://v2.tauri.app/reference/javascript/api/namespacewindow/#oncloserequested)

# 자정이 지났는데 달력은 왜 여전히 어제를 가리킬까요?

> 작성자 검토용 초안 · React와 상태·데이터

12월 31일 밤 11시 59분에 일정 화면을 열었다고 생각해 봅시다. 자정이 지나 새해가 됐는데, 새로고침하기 전까지 달력의 오늘 표시가 12월 31일에 남아 있습니다. 최근 30일을 보여주는 통계도 어제까지의 기간을 유지하고요.

그러면 날짜가 바뀔 때 달력을 무조건 오늘로 옮기면 될까요? 1월 3일에 잡힌 일정을 미리 보고 있었다면, 자정이 지나도 3일의 일정을 그대로 보고 싶을 겁니다.

Next Role에서 화면을 열어둔 채 한국 시간 자정을 넘기는 경우를 다뤘습니다. [12월 15일 수정 기록](https://github.com/qtaghdi/next-role/pull/62)을 보면 달력의 오늘 표시, 마감 목록, 통계의 상대 기간을 갱신하면서 직접 선택한 날짜는 유지하도록 작업했습니다. 날짜를 바꾸는 기능이라기보다는, 시간이 지나면 어떤 값이 바뀌어야 하는지를 다시 나누는 일이었습니다.

## 오늘이라는 값을 먼저 살펴봅시다

한국에서 자정이 됐다고 UTC 기준으로도 날짜가 바뀌는 건 아닙니다. UTC 시각 `2026-12-31T15:00:01Z`는 서울에서 2027년 1월 1일 00시 00분 01초입니다. UTC 날짜만 잘라 쓰면 여기서 하루가 어긋납니다.

아래 코드를 Node.js나 브라우저 콘솔에서 실행해 보세요. 서울 기준 날짜를 얻고, 그 날짜를 끝으로 하는 최근 30일의 범위와 달력에서 선택한 날짜를 계산합니다. 실제 사용자 데이터 대신 정해둔 시각을 넣은 설명용 예제입니다.

```js
const formatter = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const seoulDate = (instant) => {
  const parts = Object.fromEntries(
    formatter.formatToParts(new Date(instant)).map(({ type, value }) => [
      type,
      value,
    ]),
  );
  return `${parts.year}-${parts.month}-${parts.day}`;
};

const shiftDate = (dateKey, days) => {
  const date = new Date(`${dateKey}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
};

const describe = (instant, selectedDate = null) => {
  const today = seoulDate(instant);
  return {
    today,
    selected: selectedDate ?? today,
    from: shiftDate(today, -29),
    to: today,
  };
};

console.table([
  describe("2026-12-31T14:59:58Z"),
  describe("2026-12-31T15:00:01Z"),
  describe("2027-01-01T15:01:00Z", "2027-01-03"),
]);
```

| 서울 기준 오늘 | 달력에서 선택한 날짜 | 최근 30일 (양 끝 포함) |
| --- | --- | --- |
| 2026-12-31 | 2026-12-31 | 2026-12-02 ~ 2026-12-31 |
| 2027-01-01 | 2027-01-01 | 2026-12-03 ~ 2027-01-01 |
| 2027-01-02 | 2027-01-03 | 2026-12-04 ~ 2027-01-02 |

`Intl.DateTimeFormat`에 시간대를 명시하고 `formatToParts()`로 연·월·일을 따로 얻었습니다. 이 방식은 실행 환경의 현지 날짜나 지역별 출력 구분자에 의존하지 않습니다. [Intl.DateTimeFormat 명세](https://tc39.es/ecma402/#sec-intl.datetimeformat-constructor)와 [formatToParts() 명세](https://tc39.es/ecma402/#sec-intl.datetimeformat.prototype.formattoparts)를 참고했습니다.

여기서 `shiftDate()`는 이미 구해둔 날짜 문자열의 달력상 앞뒤 날짜를 계산할 뿐입니다. UTC 자정으로 만든 `Date`는 그 계산을 위한 도구이지, 서울에서 일정이 시작하는 실제 시각이 아닙니다. 오늘도 포함해서 30일이므로 30이 아니라 29를 뺍니다.

마지막 행을 보면 오늘은 2일로 바뀌었는데도 직접 고른 3일은 유지됐습니다. 둘 다 날짜 문자열이지만 의미는 다른 값이죠.

## 처음 읽은 오늘과 계속 바뀌는 오늘

기존 Next Role의 일정 화면에서는 다음과 같이 상태를 초기화했습니다.

```tsx
const [date, setDate] = useState(today);
```

`today`는 호출할 때 서울 기준 날짜를 반환하는 함수입니다. 문제는 `useState(today)`에서 React가 이 함수를 초기값을 구하는 데 사용한다는 점입니다. [React의 useState 문서](https://react.dev/reference/react/useState)에 나오는 초기화 함수의 동작입니다. 자정이 지났다고 이 상태가 다시 초기화되지는 않습니다. 별도로 렌더링을 유발하는 일도 없다면 그 시점의 `today()` 호출 결과로 그린 표시 역시 바뀌지 않습니다.

반대로 다른 이벤트가 생겨 화면이 다시 렌더링되면 `today()`는 새 날짜를 반환할 수 있지만, 사용자가 날짜를 바꾸지 않았다면 `date`는 여전히 어제입니다. 오늘을 따라가는 상태와 사용자가 날짜를 선택한 상태를 하나에 담았기 때문입니다.

수정한 화면에서는 두 값을 다음과 같이 나눴습니다.

```tsx
const currentDate = useSeoulDate();
const [selectedDate, setSelectedDate] = useState<string | null>(null);
const date = selectedDate ?? currentDate;
```

`currentDate`는 시계에서 구한 오늘이고 `selectedDate`는 사용자가 고른 날짜입니다. Next Role에서는 오늘을 선택하면 다시 오늘을 따라가도록 `null`을 사용합니다. 다른 날짜를 명시적으로 고른 동안에는 오늘이 바뀌더라도 해당 날짜를 보여줍니다. [일정 화면 구현 변경](https://github.com/qtaghdi/next-role/pull/62/files)

통계의 최근 30일이나 최근 90일도 같은 방식으로 생각할 수 있습니다. 사용자가 선택한 것은 12월 2일부터 31일까지라는 두 날짜보다 ‘최근 30일’이라는 기준입니다. 이 경우 선택한 기준을 상태에 두고 각 날짜는 오늘로부터 계산합니다. 반면 직접 지정한 시작일과 종료일은 시간이 흘러도 유지합니다.

**현재 시각에 따라 바뀌는 값은 현재 시각으로부터 구하고, 사용자가 선택한 값은 별도의 상태로 남깁니다.**

## 자정에 타이머만 걸어두면 될까요?

매초 `Date.now()`를 읽으면서 오늘이 바뀌었는지 검사할 수도 있습니다. 일 단위로 바뀌는 값에 그런 빈도가 필요할까요? 현재 시각에서 다음 서울 자정까지 남은 시간을 구하고 한 번의 `setTimeout`으로 확인할 수 있습니다. 앞의 예제에서 첫 번째 시각은 서울 자정까지 2,000ms가 남았으니 그만큼 뒤에 날짜를 읽도록 예약하는 겁니다.

근데 타이머는 정확한 시각에 실행된다는 보장이 없습니다. 작업이 밀리거나 화면이 백그라운드에 있는 동안 실행이 지연될 수 있습니다. [HTML Standard의 타이머 명세](https://html.spec.whatwg.org/multipage/timers-and-user-prompts.html#timers)에서도 예약 시각에 정확히 실행되는 것을 보장하지 않습니다.

밤에 노트북을 덮었다가 며칠 뒤 열었는데, 콜백 한 번을 기준으로 어제 날짜에 하루만 더하면 아직도 날짜가 틀리겠죠. 그래서 알림이 왔을 때 지난 값에 하루를 더하지 않고, **그 시점의 실제 시각을 다시 읽어 오늘을 구합니다.** 다음 확인 시각도 새로 계산하고요.

Next Role의 [`seoul-date.ts`](https://github.com/qtaghdi/next-role/blob/5fc927dcd58c9004a11507f8a5b70325cc4a96d1/apps/web/src/features/workspace/seoul-date.ts)는 이 계산을 타이머와 `visibilitychange`, `focus`, `pageshow`에서 실행하도록 만들었습니다. 탭의 표시 상태가 달라지는 [visibilitychange](https://developer.mozilla.org/en-US/docs/Web/API/Document/visibilitychange_event), 창이 포커스를 얻는 [focus](https://developer.mozilla.org/en-US/docs/Web/API/Window/focus_event), 뒤로 가기 등으로 문서가 복원될 수도 있는 [pageshow](https://developer.mozilla.org/en-US/docs/Web/API/Window/pageshow_event)는 각각 현재 날짜를 다시 확인할 기회입니다. 세 이벤트가 모든 절전 복귀 상황에서 반드시 실행된다는 뜻은 아닙니다.

이때 React 외부에서 변화하는 값을 연결하는 데 `useSyncExternalStore`를 사용했습니다. 실제 구현에서 `subscribe`는 타이머와 이벤트 리스너를 등록합니다. 콜백이 실행되면 기존 타이머를 지우고 다음 자정에 다시 예약한 뒤 React에 날짜가 바뀌었을 가능성을 알립니다. 구독 해제 시에는 타이머와 리스너를 정리합니다. 두 번째 인자인 `today`는 현재 날짜를 읽는 함수입니다.

```ts
export const useSeoulDate = () =>
  useSyncExternalStore(subscribe, today);
```

구독 콜백이 호출되면 React는 값을 다시 읽습니다. 날짜가 바뀌지 않았다면 동일한 문자열을 반환하므로 변경 알림만으로 화면을 다시 그릴 필요는 없습니다. [React의 useSyncExternalStore 문서](https://react.dev/reference/react/useSyncExternalStore)를 보면 구독과 값 읽기, 정리의 역할을 구분합니다. 물론 한 컴포넌트에서만 사용할 값이라면 `useState`와 `useEffect`로 타이머를 연결해도 됩니다. 여러 화면에서 같은 날짜 기준을 사용한다면 읽기와 구독 규칙을 함께 묶어두는 편이 편리합니다.

이 구현에서 다음 자정을 계산할 때 `+09:00`과 24시간을 이용한 것은 현대 한국 시간에 한정된 선택입니다. 일광절약시간제가 있는 시간대까지 지원한다면 현지 날짜가 바뀌는 실제 순간을 시간대 규칙에 따라 계산해야 합니다. 서버 렌더링을 적용한다면 세 번째 인자인 `getServerSnapshot`으로 서버에서 사용한 날짜와 하이드레이션의 초기 날짜를 일치시키는 처리도 필요합니다.

## 날짜 표시가 바뀌었다고 데이터도 바뀌었을까요?

오늘 표시만 1월 1일로 옮겨도 목록의 데이터는 여전히 이전 요청의 응답일 수 있습니다. 특히 같은 달 안에서 자정을 넘겼다면 조회하는 달력의 기간은 그대로일 수 있습니다.

Next Role의 일정 조회는 달력 범위의 이벤트뿐 아니라 서버 시각 `now()`보다 마감 시각이 미래인 공고를 함께 반환합니다. [일정 조회 SQL](https://github.com/qtaghdi/next-role/blob/5fc927dcd58c9004a11507f8a5b70325cc4a96d1/supabase/migrations/20261210030000_schedule_ranges.sql)에서 확인할 수 있습니다. 달력 범위가 그대로여도 시간에 종속된 데이터가 있다는 뜻입니다. PR에서는 일정 조회의 캐시 키에 오늘 날짜를 추가하고 상대 기간 통계의 시작일과 종료일도 새로 계산합니다.

하루가 바뀔 때 구분해야 하는 캐시라면 이런 기준을 키에 둘 수 있습니다. 다만 날짜를 추가하는 것만으로 하루 중의 마감도 실시간으로 반영되는 것은 아닙니다. 더 잦은 갱신이 필요한 정보는 적절한 재조회 정책이나 실제 마감 시점에 맞춘 무효화를 별도로 생각해야 합니다. 날짜와 무관한 조회에까지 오늘을 키로 넣으면 불필요하게 캐시를 나누게 됩니다. [TanStack Query의 Query Keys 문서](https://tanstack.com/query/latest/docs/framework/react/guides/query-keys)

## 자정을 기다리지 않고 확인하는 방법

이 변경의 브라우저 테스트 코드에서는 Playwright Clock을 사용합니다. 시계를 2026년 마지막 날 서울 자정 2초 전으로 맞춘 뒤 3초 앞으로 이동시켜, 오늘 표시가 2027년 1월 1일이 되고 선택 상태도 따라가는지 확인합니다.

그다음 1월 3일을 직접 선택하고 시각을 1월 2일 새벽으로 바꾼 다음 `pageshow`를 발생시킵니다. 오늘은 2일이 됐고 선택은 3일에 남아야 합니다. 통계 화면에서는 `focus`를 발생시킨 뒤 최근 30일 요청의 종료일이 2일에서 3일로 바뀌는지 확인합니다. [해당 PR의 E2E 테스트 변경](https://github.com/qtaghdi/next-role/pull/62/files)

이 방식은 실제 노트북을 닫았다 여는 모든 경우를 검사한 것이 아니라, 시계가 앞으로 이동하고 복귀 이벤트를 받는 경로를 제어한 테스트입니다. 새로 테스트를 작성한다면 페이지의 초기 스크립트가 타이머를 등록하기 전에 Clock을 설치하고, `fastForward`로 예정된 타이머가 실행되는 경우와 `setSystemTime` 후 복귀 이벤트를 명시적으로 발생시키는 경우를 나눠 확인할 수 있습니다. [Playwright Clock 문서](https://playwright.dev/docs/clock)

자정마다 모든 날짜를 오늘로 바꾸면 달력의 어제 표시는 고칠 수 있겠지만, 누군가 미리 열어둔 3일의 일정 화면도 오늘로 이동해 버립니다. 처음에 말한 두 경우 모두 자연스럽게 동작하려면, 오늘이 바뀌었다는 사실과 사용자가 날짜를 바꾸었다는 사실부터 구분해야 합니다.

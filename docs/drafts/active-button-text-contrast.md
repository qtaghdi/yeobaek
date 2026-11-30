# 활성화된 버튼의 글자는 언제부터 읽혀야 할까?

작성자 검토용 초안. 공개 글과 목차에는 아직 추가하지 않습니다.

날짜를 선택하는 화면에서 오늘 날짜를 고르는 버튼이 비활성화되어 있다고 생각해 봅시다. 선택 가능한 기간을 바꾸고 나면 오늘 날짜도 선택할 수 있게 됩니다. 버튼의 `disabled` 속성이 사라졌으니 이제 눌러도 되겠죠.

그런데 두 버튼이 같은 순간에 활성화되는데 한쪽만 잠깐 흐릿하게 보인다면 어떨까요? 버튼을 사용할 수 있다는 것과 버튼에 적힌 글자를 읽을 수 있다는 건 같은 조건일까요?

## 두 버튼을 동시에 활성화해 봅시다

아래 코드는 실제 달력을 옮겨온 것이 아니라 활성화되는 순간을 분리해서 확인하는 설명용 예제입니다. HTML 파일로 저장한 뒤 브라우저에서 열고 `두 버튼 활성화`를 눌러 보세요. 이번에는 Tab으로 버튼에 이동한 뒤 Enter를 눌러 같은 동작을 해봐도 좋습니다.

```html
<!doctype html>
<html lang="ko">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>버튼 활성화 순간 비교</title>
<style>
  body { margin: 16px; color: #333; background: #fff; }
  .samples { display: grid; gap: 12px; margin-block: 16px; }
  .samples button {
    color: #333;
    background: #fff;
    border: 1px solid #333;
    padding: 8px 12px;
    opacity: 1;
  }
  .samples button:disabled { opacity: .5; }
  .fade:not(:disabled) { transition: opacity 250ms linear; }
  @media (prefers-reduced-motion: reduce) {
    .fade:not(:disabled) { transition: none; }
  }
  output { display: block; overflow-wrap: anywhere; }
</style>
<button id="toggle" type="button">두 버튼 활성화</button>
<div class="samples">
  <div>전환 있음 <button id="fade" class="fade" disabled>오늘</button></div>
  <div>즉시 변경 <button id="instant" disabled>오늘</button></div>
</div>
<output id="result" aria-live="polite">아직 두 버튼 모두 비활성</output>
<script>
  const toggle = document.querySelector('#toggle');
  const fade = document.querySelector('#fade');
  const instant = document.querySelector('#instant');
  const result = document.querySelector('#result');

  toggle.addEventListener('click', () => {
    const enable = fade.disabled;
    fade.disabled = instant.disabled = !enable;
    toggle.textContent = enable ? '다시 비활성화' : '두 버튼 활성화';
    result.textContent = enable
      ? `활성화 직후 opacity: 전환 ${getComputedStyle(fade).opacity}, 즉시 ${getComputedStyle(instant).opacity}`
      : '두 버튼 모두 비활성';
  });
</script>
</html>
```

첫 번째 버튼에서는 `opacity`가 0.5에서 1로 바뀌는 데 시간이 걸립니다. 하지만 `disabled`는 이미 사라졌습니다. 두 번째 버튼은 활성화되는 순간 바로 불투명해집니다. 화면에서 차이가 금방 사라지더라도 마지막 줄에 활성화 직후 읽은 값을 남겨두었습니다. 다시 비활성화하고 반복해 볼 수 있습니다. 모션 감소를 설정한 환경에서는 예제의 전환도 사라지므로 두 값이 모두 1이 되는 것이 정상입니다.

## 비활성 상태와 전환 중인 상태를 구분합니다

WCAG 2.2의 [성공 기준 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)은 일반적인 크기의 텍스트와 배경 사이에 최소 4.5:1의 대비를 요구합니다. 큰 글자에는 3:1 기준이 적용되고, 실제로 사용할 수 없는 UI 컨트롤에 속한 텍스트는 이 기준의 예외입니다. 그렇다고 비활성 버튼은 언제나 흐릿하게 만들어야 한다는 뜻은 아닙니다.

비활성화된 버튼을 흐리게 표시하는 CSS 자체가 문제는 아닙니다. 문제는 스타일 전환을 사용하는 동안 실제 사용 가능 상태와 시각 상태가 서로 다른 시점에 바뀐다는 데 있습니다.

| 시점 | 전환 있음 | 즉시 변경 |
| --- | --- | --- |
| 활성화 전 | 비활성, opacity 0.5 | 비활성, opacity 0.5 |
| 활성화 직후 | 사용 가능, opacity 전환 시작 | 사용 가능, opacity 1 |
| 전환 종료 | 사용 가능, opacity 1 | 사용 가능, opacity 1 |

위 표는 예제의 상태를 설명하는 것이지 실제 Oddmash UI의 시간 측정 결과가 아닙니다. 중요한 건 250ms라는 숫자도 아닙니다. **사용할 수 있는 상태가 됐는데 글자가 아직 읽기 어려운 구간이 생긴다는 점입니다.**

텍스트의 `color` 값만 읽어서 대비를 계산하면 왜 놓치게 될까요? 예제에서는 글자색을 두 버튼 모두 `#333`, 배경을 `#fff`로 지정했습니다. 투명도를 고려하지 않은 두 색의 대비는 약 12.63:1입니다. 하지만 하얀 배경 위에 버튼 전체를 50% 투명도로 합성한 단순한 경우라면 글자색은 `#999`에 해당하고 대비는 약 2.85:1이 됩니다. 이 수치들은 중립 회색을 사용한 예제의 계산값입니다. 안티앨리어싱된 픽셀을 측정한 값도, 아래 실제 프로젝트에서 측정된 대비도 아닙니다. 배경이나 다른 조상의 투명도가 섞이면 결과는 달라집니다.

## 달력에서 발견한 짧은 구간

Oddmash UI의 [#151](https://github.com/Oddmash/oddmash-ui/issues/151)에서는 React 18과 WebKit 조합의 접근성 검사에서 DateCalendar의 Today 버튼 텍스트 대비가 4.0:1로 보고됐습니다. 당시 실패한 PR은 스타일을 변경한 작업이 아니었습니다.

여기서 바로 색상 토큰을 변경하기보다는 렌더링된 버튼 상태를 먼저 확인할 필요가 있었습니다. 이슈에서 Mahi Siddhant가 조사하겠다고 제안했고, 저는 실제 렌더 상태를 재현하고 기존 대비 검사를 유지해 달라고 [요청했습니다](https://github.com/Oddmash/oddmash-ui/issues/151#issuecomment-7186432843).

[Mahi가 공유한 재현 결과](https://github.com/Oddmash/oddmash-ui/issues/151#issuecomment-7191907056)는 활성화 직후 opacity 전환을 멈춘 React 18 + WebKit 환경에서 버튼이 이미 활성화된 상태인데 opacity는 0.5이고, axe가 3.4:1의 대비 위반을 보고했다는 것이었습니다. 완전히 불투명해진 상태에서는 위반이 없었습니다. 다만 최초 CI에서 보고된 4.0:1의 정확한 검사 시점은 재현하지 못했다고 명시했습니다. 그러므로 두 값이 같은 조건에서 나온 하나의 측정 결과라고 보면 안 됩니다.

이 경우 필요한 변경은 모든 버튼의 색상을 바꾸거나 애니메이션을 없애는 것이 아니었습니다. Mahi가 작성한 [PR #162](https://github.com/Oddmash/oddmash-ui/pull/162)는 Today 버튼에 전용 클래스를 추가하고 전환 대상에서 `opacity`만 제외했습니다. 배경색, 테두리색, 글자색 전환은 그대로 남겨두었습니다.

```scss
.om-date-calendar-today.om-button {
  transition-property: background-color, border-color, color;
}
```

이는 해당 버튼에서 선택한 해결책입니다. 다른 컨트롤에 같은 속성을 적용한다고 해서 자동으로 충분한 대비가 확보되는 것은 아닙니다. 글자색이나 배경색 자체가 같이 전환된다면 중간 상태도 따로 확인해야 합니다.

## 테스트는 정확히 어느 시점의 값을 읽어야 할까?

버튼을 활성화한 후 Playwright의 `toHaveCSS('opacity', '1')`만 확인한다면 어떻게 될까요? 이 검사는 조건을 만족할 때까지 다시 시도할 수 있습니다. 전환이 끝나고 1이 되면 결국 통과하겠죠. 하지만 우리가 알고 싶은 것은 전환을 기다린 뒤의 값이 아닙니다.

실제 [v0.12.0의 회귀 테스트](https://github.com/Oddmash/oddmash-ui/blob/v0.12.0/tests/browser/components.spec.ts#L434-L448)는 모션을 줄이지 않는 환경에서 버튼을 비활성화하고 opacity가 0.5인 상태를 확인합니다. 그 뒤 브라우저의 동일한 콜백 안에서 비활성 속성을 제거하고 바로 계산된 opacity를 읽습니다.

```ts
const enabledOpacity = await today.evaluate((button: HTMLButtonElement) => {
  button.disabled = false;
  return getComputedStyle(button).opacity;
});

expect(enabledOpacity).toBe('1');
```

여기서 값은 콜백이 실행될 때 한 번만 읽습니다. 이미 저장한 문자열을 비교하기 때문에 나중에 전환이 끝나면서 검사가 자동으로 통과하지 않습니다. 이 테스트는 달력의 전체 날짜 선택 흐름을 재현하는 테스트가 아니라 버튼 활성화 순간의 스타일 계약을 격리한 회귀 테스트입니다.

그렇다면 opacity가 1이면 접근성 검사도 없애도 될까요? 아닙니다. 출시된 테스트에는 이 회귀 테스트와 별개로 [실제 컴포넌트의 라이트·다크 상태를 axe로 검사하는 테스트](https://github.com/Oddmash/oddmash-ui/blob/v0.12.0/tests/browser/components.spec.ts#L390-L406)가 남아 있습니다. 첫 번째는 활성화와 불투명해지는 시점이 어긋나지 않는지를 확인하고, 두 번째는 실제 렌더 색상과 접근성 위반을 검사합니다. 하나가 다른 하나를 대체하는 관계가 아닙니다.

## 모션은 언제 유지해도 괜찮을까?

애니메이션을 사용하면 상태가 바뀌었다는 걸 자연스럽게 전달할 수 있습니다. 하지만 애니메이션이 끝날 때까지 사용자가 알아야 하는 정보를 늦출 필요는 없습니다. 위 달력 사례처럼 텍스트의 가독성을 먼저 확보하고 테두리나 배경 등 나머지 피드백을 필요한 범위에서 전환하는 것도 방법입니다.

반대로 버튼의 활성화를 전환 완료까지 기다리게 하면 대비 문제를 피할 수 있을지는 몰라도 그동안 버튼을 쓸 수 없게 됩니다. 사용자에게 더 빠른 조작이 필요한 화면이라면 다른 문제를 만드는 셈입니다.

모션 감소 설정에서는 움직임 없이도 어떤 상태가 바뀌었는지 알 수 있어야 합니다. 또 일반 설정에서는 빠른 활성화·비활성화 반복, 키보드 조작, 두 테마와 배경별 대비를 각각 확인해 볼 수 있습니다. opacity 검사가 성공했다고 해서 모든 중간 색상의 대비, 실제 스크린리더 경험 또는 전체 접근성이 검증됐다고 말할 수는 없습니다.

버튼이 활성화되는 순간을 직접 확인해 보면 우리가 디자인한 상태가 단순히 클래스 이름이나 최종 색상의 문제가 아니라는 걸 알 수 있습니다. 사용자가 버튼을 사용할 수 있을 때 그 버튼이 어떤 동작인지도 읽을 수 있어야 하니까요.

## 참고 자료

- [Oddmash UI #151: WebKit 대비 실패와 조사](https://github.com/Oddmash/oddmash-ui/issues/151), [재현 보고](https://github.com/Oddmash/oddmash-ui/issues/151#issuecomment-7191907056)
- [Oddmash UI #162: Today 버튼 활성화 시점 수정](https://github.com/Oddmash/oddmash-ui/pull/162)
- [v0.12.0: 활성화 순간 회귀 테스트](https://github.com/Oddmash/oddmash-ui/blob/v0.12.0/tests/browser/components.spec.ts#L434-L448), [별도 axe 검사](https://github.com/Oddmash/oddmash-ui/blob/v0.12.0/tests/browser/components.spec.ts#L390-L406)
- [W3C: WCAG 2.2 텍스트 대비 최소 기준 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)

---

작성자 검토 메모: 코드 블록의 HTML을 그대로 실행한 Linux Chromium 158에서 320/1280px 일반 모션의 첫 활성화는 전환 0.5, 즉시 1을, 390px 모션 감소는 둘 다 1을 표시했습니다. Tab·Enter·Space, 포인터 재실행, 초기 비활성 상태, 전환 완료, 화면 넘침 없음과 페이지 오류 없음을 확인했습니다. 예제 대비 계산도 별도로 확인했습니다. 이는 설명용 HTML 검증이며 실제 Oddmash UI의 WebKit 측정이나 axe 전체 검사를 재실행한 것이 아닙니다. 공개 시점에는 HTML 비교를 여백의 기존 ExampleFrame 안에 넣을지, 짧은 상태표와 코드로 유지할지 결정합니다. 실제 경험의 서술 범위는 위 공개 댓글과 PR에 한정했습니다. 관련 공개 글: 비활성화와 접근성 상태, 키보드 포커스 링, 테스트의 검증 범위. 서로 다른 주제인 비활성 속성의 의미를 재설명하기보다는 활성화 순간과 전환 중 대비의 계약에 집중했습니다.

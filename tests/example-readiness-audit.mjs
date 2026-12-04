import assert from "node:assert/strict";

const examples = [
  ["architecture/delivery", "asset-base"],
  ["react/state-snapshot", "state-snapshot"],
  ["react/error-handling", "error-feedback"],
  ["react/controlled-input", "applied-date-filter"],
  ["react/effects", "resize-subscription"],
  ["react/query-keys", "query-key-cache"],
  ["react/state-location", "edit-history"],
  ["browser/storage", "storage-lifetime"],
  ["browser/layout-observation", "layout-observation-preview"],
  ["browser/events", "event-propagation"],
  ["accessibility/semantic-controls", "semantic-controls"],
  ["accessibility/focus-ring", "focus-ring"],
  ["accessibility/disabled-state", "disabled-state"],
  ["accessibility/reference-tooltip", "reference-tooltip"],
  ["accessibility/tab-order", "tab-order"],
  ["design-system/input-leading-icon", "input-identity"],
  ["language/type-runtime", "runtime-user"],
  ["design/feedback", "save-feedback"],
  ["design/loading-states", "loading-states"],
  ["design/visual-hierarchy", "visual-hierarchy"],
  ["css/flex-overflow", "flex-overflow"],
  ["css/stacking-context", "stacking-context"],
  ["css/viewport", "viewport-units"],
  ["css/text-wrap", "text-wrap-preview"],
];

const priority = new Set(["asset-base", "applied-date-filter", "resize-subscription", "query-key-cache", "runtime-user", "save-feedback"]);
const nativeControls = "button, input:not([type=hidden]), select, textarea";
const readInitial = frame => frame.evaluate(element => ({
  values: [...element.querySelectorAll("input:not([type=hidden]), select")].map(input => [input.value, input.checked]),
  outputs: [...element.querySelectorAll("output")].map(output => output.textContent),
}));

const firstAction = async (frame, module) => {
  if (module === "query-key-cache") {
    await frame.getByRole("button", { name: "펜 조회" }).press("Enter");
    assert.match(await frame.locator(".inline-example__loaded").innerText(), /저장된 키 1개[\s\S]*검정 펜, 파란 펜/);
    await frame.getByRole("button", { name: "검색어 제외" }).press("Enter");
    await frame.getByRole("button", { name: "펜 조회" }).press("Enter");
    await frame.getByRole("button", { name: "노트 조회" }).press("Enter");
    assert.match(await frame.locator(".inline-example__loaded").innerText(), /캐시에서 반환[\s\S]*검정 펜, 파란 펜/);
  } else if (module === "applied-date-filter") {
    const apply = frame.getByRole("button", { name: "적용" });
    await frame.getByLabel("시작일").fill("2026-11-15");
    assert.ok(await apply.isDisabled());
    assert.match(await frame.getByRole("status").textContent(), /늦을 수 없습니다/);
    await frame.getByLabel("종료일").fill("2026-11-20");
    await apply.press("Enter");
    assert.match(await frame.locator(".inline-example__loaded").innerText(), /2026-11-15[\s\S]*모바일 검증[\s\S]*배포 검증/);
  } else if (module === "runtime-user") {
    const response = frame.getByRole("combobox", { name: "API 응답" });
    await response.focus();
    await frame.page().keyboard.press("Shift+Tab");
    await frame.page().keyboard.press("Tab");
    assert.ok(await response.evaluate(element => element === document.activeElement));
    // Native popup key handling varies by platform in headless browsers.
    await response.selectOption("valid");
    assert.match(await frame.locator("pre").textContent(), /"여백"/);
    assert.deepEqual(await frame.locator("output").allTextContents(), ["여백님, 안녕하세요.", "여백님, 안녕하세요."]);
  } else if (module === "resize-subscription") {
    await frame.getByRole("button", { name: "패널 좁히기" }).press("Enter");
    assert.equal(await frame.locator(".resize-subscription__panel").getAttribute("data-wide"), "false");
    await frame.getByRole("button", { name: "크기 관찰" }).press("Enter");
    await frame.locator("output").filter({ hasText: /\d+px/ }).waitFor();
  } else if (module === "save-feedback") {
    await frame.getByRole("button", { name: "변경 사항 저장" }).press("Enter");
    assert.equal(await frame.locator(".save-feedback__preview").getAttribute("data-phase"), "pending");
    await frame.getByRole("button", { name: "실패 응답 보내기" }).press("Enter");
    await frame.getByRole("button", { name: "다시 시도" }).waitFor();
    await frame.getByRole("button", { name: "다시 시도" }).press("Enter");
    await frame.getByRole("button", { name: "성공 응답 보내기" }).press("Enter");
    await frame.getByText("변경 사항을 저장했습니다.", { exact: true }).waitFor();
  } else if (module === "asset-base") {
    await frame.getByRole("button", { name: "도메인 루트" }).press("Enter");
    assert.equal(await frame.locator(".asset-base__preview code").textContent(), "/favicon.svg");
    await frame.getByRole("button", { name: "프로젝트 경로" }).press("Enter");
    assert.equal(await frame.locator(".asset-base__preview code").textContent(), "/yeobaek/favicon.svg");
  }
};

const checkDelayed = async (browser, origin, route, module, width, theme, screenshotDir) => {
  const page = await browser.newPage({ viewport: { width, height: 900 }, colorScheme: theme, reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  const pattern = `**/${module}.*.js`;
  await page.route(pattern, async request => { await gate; await request.continue(); });
  try {
    const requested = page.waitForRequest(pattern);
    const address = `${origin}/yeobaek/${route}/`;
    const response = await page.goto(address, { waitUntil: "domcontentloaded" });
    assert.ok(response?.ok(), route);
    const frame = page.locator(".example-frame").filter({ has: page.locator(`astro-island[component-url*="/${module}."]`) });
    await frame.scrollIntoViewIfNeeded();
    await requested;
    await page.evaluate(() => document.fonts.ready);
    const guard = frame.locator(".example-readiness");
    assert.ok(await guard.evaluate(element => element.disabled), route);
    const preparing = guard.getByText("예제를 준비하는 중입니다.", { exact: true });
    await preparing.waitFor();
    const statusBounds = await preparing.boundingBox();
    const frameBounds = await frame.boundingBox();
    assert.ok(statusBounds && frameBounds && statusBounds.y >= frameBounds.y && statusBounds.y + statusBounds.height <= frameBounds.y + frameBounds.height, `${route}: readiness label is clipped`);
    const controls = await guard.locator(nativeControls).evaluateAll(elements => elements.map(element => ({
      disabled: element.matches(":disabled"), cursor: getComputedStyle(element).cursor,
    })));
    assert.ok(controls.length && controls.every(control => control.disabled && control.cursor === "not-allowed"), `${route}: ${JSON.stringify(controls)}`);
    const before = await readInitial(guard);
    const height = await frame.evaluate(element => element.getBoundingClientRect().height);
    const pointerTarget = guard.locator("button:visible, select:visible, input:visible").first();
    await pointerTarget.scrollIntoViewIfNeeded();
    const bounds = await pointerTarget.boundingBox();
    assert.ok(bounds, route);
    await page.mouse.click(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
    assert.deepEqual(await readInitial(guard), before, route);
    await guard.evaluate(element => { element.tabIndex = -1; element.focus(); });
    await page.keyboard.press("Tab");
    assert.ok(await guard.evaluate(element => {
      const focused = document.activeElement;
      return focused === element || !element.contains(focused) || focused.matches("[role=region]");
    }), `${route}: unready interactive control received focus`);
    if (module === "reference-tooltip") {
      const link = guard.getByRole("link", { name: "가이드 참고 링크" });
      assert.equal(await link.getAttribute("href"), null);
      assert.equal(await link.getAttribute("aria-disabled"), "true");
    }
    if (module === "semantic-controls") {
      const fake = guard.locator("div.inline-example__button");
      assert.equal(await fake.getAttribute("data-example-inactive"), "true");
      await fake.click();
      assert.equal(await fake.textContent(), "클릭 0");
    }
    assert.equal(page.url(), address, route);
    if (screenshotDir && priority.has(module)) await frame.screenshot({ path: `${screenshotDir}/${module}-preparing-${width}.png` });
    release();
    await frame.locator(".example-readiness:not(:disabled)").waitFor();
    assert.equal(await frame.getByText("예제를 준비하는 중입니다.", { exact: true }).count(), 0);
    assert.ok(await guard.locator("button:enabled, input:enabled, select:enabled, textarea:enabled").count(), route);
    if (module === "semantic-controls") {
      const fake = guard.locator("div.inline-example__button");
      await fake.click();
      assert.equal(await fake.textContent(), "클릭 1");
    }
    if (priority.has(module)) {
      assert.ok(Math.abs(await frame.evaluate(element => element.getBoundingClientRect().height) - height) < 2, `${route}: readiness changed layout`);
      await firstAction(frame, module);
      assert.ok(await frame.evaluate(element => element.contains(document.activeElement)), `${route}: first input lost focus`);
      if (screenshotDir) await frame.screenshot({ path: `${screenshotDir}/${module}-ready-${width}.png` });
    }
    assert.equal(page.url(), address, route);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2), route);
    assert.deepEqual(errors, [], route);
  } finally {
    release();
    await page.close();
  }
};

export const auditExampleReadiness = async (browser, origin, screenshotDir) => {
  for (const [route, module] of examples) await checkDelayed(browser, origin, route, module, 390, "light", screenshotDir);
  for (const [width, theme] of [[320, "dark"], [1280, "light"]]) {
    for (const [route, module] of examples.filter(([, module]) => priority.has(module))) {
      await checkDelayed(browser, origin, route, module, width, theme, screenshotDir);
    }
  }
  const page = await browser.newPage({ viewport: { width: 320, height: 900 }, colorScheme: "dark", javaScriptEnabled: false });
  try {
    for (const [route, module] of examples) {
      const response = await page.goto(`${origin}/yeobaek/${route}/`);
      assert.ok(response?.ok(), route);
      const guard = page.locator(`astro-island[component-url*="/${module}."] .example-readiness`);
      assert.ok(await guard.evaluate(element => element.disabled), route);
      await guard.getByText("예제를 준비하는 중입니다.", { exact: true }).waitFor();
      assert.ok((await guard.innerText()).replace("예제를 준비하는 중입니다.", "").trim().length > 0, route);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2), route);
    }
  } finally {
    await page.close();
  }
  console.log("All 24 remaining React-dependent examples: deferred module, native controls, first input, no-script and responsive readiness passed");
};

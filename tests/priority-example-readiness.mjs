import assert from "node:assert/strict";

const scenarios = [
  { route: "language/async-requests", module: "request-order", label: "응답 순서 비교", role: "button", control: "A 실패 재현" },
  { route: "architecture/module-boundaries", module: "changed-diagnostics-preview", label: "전체 경계 진단의 변경 파일 분류", role: "radio", control: "파일 삭제" },
  { route: "architecture/testing", module: "diagnostic-comparison", label: "전체 검사와 증분 후보의 진단 비교", role: "radio", control: "한 건의 경로 변경" },
];

const readResult = async (frame, scenario) => {
  if (scenario.module === "request-order") return frame.locator("output").allTextContents();
  if (scenario.module === "changed-diagnostics-preview") return frame.locator("[data-bucket]").evaluateAll(elements => elements.map(element => element.dataset.bucket));
  return frame.locator(".diagnostic-comparison__result").textContent();
};

export const auditPriorityExampleReadiness = async (browser, origin, screenshotDir) => {
  for (const [width, theme] of [[320, "dark"], [1280, "light"]]) {
    for (const scenario of scenarios) {
      const page = await browser.newPage({ viewport: { width, height: 900 }, colorScheme: theme, reducedMotion: "reduce" });
      const errors = [];
      page.on("pageerror", error => errors.push(error.message));
      let release;
      const gate = new Promise(resolve => { release = resolve; });
      const modulePattern = `**/${scenario.module}.*.js`;
      await page.route(modulePattern, async route => { await gate; await route.continue(); });
      try {
        const moduleRequested = page.waitForRequest(modulePattern);
        const response = await page.goto(`${origin}/yeobaek/${scenario.route}/`, { waitUntil: "domcontentloaded" });
        assert.ok(response?.ok());
        const frame = page.getByRole("region", { name: scenario.label, exact: true });
        await frame.scrollIntoViewIfNeeded();
        await moduleRequested;
        await page.evaluate(() => document.fonts.ready);
        assert.equal(await frame.locator("astro-island[ssr]").count(), 1);
        const control = frame.getByRole(scenario.role, { name: scenario.control, exact: true });
        const inputSurface = scenario.role === "radio" ? frame.locator("label").filter({ hasText: scenario.control }) : control;
        const initialResult = await readResult(frame, scenario);
        for (const input of await frame.getByRole(scenario.role).all()) assert.ok(await input.isDisabled());
        await frame.getByText("예제를 준비하는 중입니다.", { exact: true }).waitFor();
        assert.equal(await inputSurface.evaluate(element => getComputedStyle(element).cursor), "not-allowed");
        if (scenario.role === "radio") assert.equal(await control.evaluate(element => getComputedStyle(element).opacity), "0", "the native radio stays visually hidden inside its styled label");
        const bounds = await inputSurface.boundingBox();
        assert.ok(bounds);
        await page.mouse.click(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
        assert.deepEqual(await readResult(frame, scenario), initialResult);
        if (scenario.role === "radio") assert.equal(await control.isChecked(), false, "the pre-hydration selection must not change");
        await frame.evaluate(element => { element.tabIndex = -1; element.focus(); });
        await page.keyboard.press("Tab");
        assert.equal(await frame.evaluate(element => element.contains(document.activeElement)), false, "disabled controls must be skipped by Tab");
        const previousHeight = await frame.evaluate(element => element.getBoundingClientRect().height);
        if (screenshotDir) await frame.screenshot({ path: `${screenshotDir}/${scenario.module}-preparing-${width}.png` });

        release();
        await frame.locator("astro-island[ssr]").waitFor({ state: "detached" });
        await frame.locator("button:disabled, input[type=radio]:disabled").first().waitFor({ state: "detached" });
        assert.equal(await frame.getByText("예제를 준비하는 중입니다.", { exact: true }).count(), 0);
        assert.deepEqual(await readResult(frame, scenario), initialResult);
        assert.ok(Math.abs(await frame.evaluate(element => element.getBoundingClientRect().height) - previousHeight) < 2, "readiness should not move subsequent content");
        assert.equal(await inputSurface.evaluate(element => getComputedStyle(element).cursor), "pointer");
        await control.press(scenario.role === "radio" ? "Space" : "Enter");
        assert.ok(await control.evaluate(element => element === document.activeElement && element.matches(":focus-visible")));
        if (scenario.module === "request-order") {
          await frame.getByText("A 오류", { exact: true }).waitFor();
          assert.deepEqual(await readResult(frame, scenario), ["A 오류", "B 결과"]);
        } else if (scenario.module === "changed-diagnostics-preview") {
          assert.deepEqual(await readResult(frame, scenario), ["focused", "focused"]);
        } else {
          assert.match(await readResult(frame, scenario), /누락 1건, 추가 1건/);
        }
        assert.ok(await frame.evaluate(element => element.scrollWidth <= element.clientWidth + 2));
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2));
        assert.deepEqual(errors, []);
        if (screenshotDir) await frame.screenshot({ path: `${screenshotDir}/${scenario.module}-first-input-${width}.png` });
      } finally {
        release();
        await page.close();
      }
    }
  }
  console.log("Priority example delayed module readiness, first keyboard input and layout passed");
};

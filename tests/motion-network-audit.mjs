import assert from "node:assert/strict";
import { auditPublishedArticles } from "./published-articles-audit.mjs";
import { auditPublishedNavigation } from "./published-navigation-audit.mjs";
import { auditLandingHandwriting } from "./landing-handwriting-audit.mjs";
import { auditInteractionScenes } from "./interaction-scenes-audit.mjs";

const base = (origin) => origin + "/yeobaek/";
const storySelector = ".visual-story";

const checkPaintOrder = async (page, frame) => {
  const top = await page.locator(".story-art--stacking").evaluate((art) => {
    const child = art.querySelector(".story-art__layer-child");
    const sibling = art.querySelector(".story-art__layer-b");
    const a = child.getBoundingClientRect();
    const b = sibling.getBoundingClientRect();
    const left = Math.max(a.left, b.left);
    const right = Math.min(a.right, b.right);
    const top = Math.max(a.top, b.top);
    const bottom = Math.min(a.bottom, b.bottom);
    if (right <= left || bottom <= top) return "no overlap";
    const visible = document.elementFromPoint((left + right) / 2, (top + bottom) / 2);
    return visible?.closest(".story-art__layer-child") === child ? "A"
      : visible?.closest(".story-art__layer-b") === sibling ? "B" : "unknown";
  });
  assert.equal(top, frame === 1 ? "B" : "A");
};

const checkMotion = async (browser, origin) => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  try {
    const setMotion = async (reducedMotion) => {
      await page.evaluate(() => {
        delete document.documentElement.dataset.qaMotion;
        matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", event => {
          document.documentElement.dataset.qaMotion = event.matches ? "reduce" : "no-preference";
        }, { once: true });
      });
      await page.emulateMedia({ reducedMotion });
      await page.waitForFunction(expected => document.documentElement.dataset.qaMotion === expected, reducedMotion);
    };
    await page.clock.install();
    await page.goto(base(origin) + "css/stacking-context/");
    const story = page.locator(storySelector);
    await story.scrollIntoViewIfNeeded();
    await page.locator("astro-island[ssr]:has(.visual-story)").waitFor({ state: "hidden" });
    await story.getByRole("button", { name: "자동 재생 시작" }).click();
    await page.waitForFunction(() => document.querySelector(".visual-story")?.dataset.playing === "true");
    for (let index = 0; index < 3; index++) {
      await page.waitForFunction(expected => Number(document.querySelector(".visual-story")?.dataset.frame) === expected, index);
      await checkPaintOrder(page, index);
      if (index < 2) await page.clock.fastForward(6500);
    }
    await story.getByRole("button", { name: "자동 재생 일시 정지" }).click();
    await page.waitForFunction(() => document.querySelector(".visual-story")?.dataset.playing === "false");
    const paused = await story.getAttribute("data-frame");
    await page.clock.fastForward(13000);
    assert.equal(await story.getAttribute("data-frame"), paused);

    await story.getByRole("button", { name: "자동 재생 시작" }).click();
    await page.waitForFunction(() => document.querySelector(".visual-story")?.dataset.playing === "true");
    const toc = page.locator("starlight-toc nav");
    await toc.getByRole("link", { name: "참고 자료", exact: true }).click();
    await page.waitForFunction(() => document.querySelector(".visual-story")?.dataset.playing === "false");
    const offscreen = await story.getAttribute("data-frame");
    await page.clock.fastForward(13000);
    assert.equal(await story.getAttribute("data-frame"), offscreen);
    await toc.getByRole("link", { name: "직접 숫자를 바꿔봅시다" }).click();
    await story.locator(".visual-story__stage").evaluate(stage => stage.scrollIntoView({ block: "center", behavior: "instant" }));
    await page.waitForFunction(() => document.querySelector(".visual-story")?.dataset.playing === "true");
    await page.clock.fastForward(6500);
    await page.waitForFunction(previous => document.querySelector(".visual-story")?.dataset.frame !== previous, offscreen);

    await page.evaluate(() => {
      Object.defineProperty(document, "hidden", { configurable: true, value: true });
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await page.waitForFunction(() => document.querySelector(".visual-story")?.dataset.playing === "false");
    const hiddenFrame = await story.getAttribute("data-frame");
    await page.clock.fastForward(13000);
    assert.equal(await story.getAttribute("data-frame"), hiddenFrame);
    await page.evaluate(() => {
      Reflect.deleteProperty(document, "hidden");
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await page.waitForFunction(() => document.querySelector(".visual-story")?.dataset.playing === "true");

    await setMotion("no-preference");
    await setMotion("reduce");
    await page.waitForFunction(() => document.querySelector(".visual-story")?.dataset.playing === "false");
    assert.equal(await story.getByRole("button", { name: "자동 재생 시작" }).count(), 1);

    await setMotion("no-preference");
    const summary = page.locator(".sidebar-content summary").filter({ hasText: "03 · React와 상태·데이터" });
    const group = summary.locator("..");
    await summary.click();
    await page.waitForFunction(() => [...document.querySelectorAll(".sidebar-content details")].some(details =>
      details.querySelector("summary")?.textContent?.includes("03 · React") && details.querySelector("ul")?.style.overflow === "hidden"));
    await setMotion("reduce");
    await page.waitForFunction(() => [...document.querySelectorAll(".sidebar-content details")].some(details =>
      details.querySelector("summary")?.textContent?.includes("03 · React") && details.open && details.querySelector("ul")?.style.overflow === ""));
    await summary.click();
    assert.equal(await group.getAttribute("open"), null);
    await summary.click();
    assert.notEqual(await group.getAttribute("open"), null);
  } finally {
    await page.close();
  }
};

const checkCenteredPlayback = async (browser, origin) => {
  for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    const page = await browser.newPage({ viewport, reducedMotion: "no-preference" });
    try {
      await page.clock.install();
      await page.goto(base(origin) + "integrations/docx-dropdown-choice/");
      await page.evaluate(() => document.fonts.ready);
      const story = page.locator(storySelector);
      const stage = story.locator(".visual-story__stage");
      const playing = (value) => story.and(page.locator(`[data-playing="${value}"]`)).waitFor();
      const offscreen = await stage.evaluate(element => {
        const rect = element.getBoundingClientRect();
        const maxScroll = document.documentElement.scrollHeight - innerHeight;
        if (rect.top + scrollY > innerHeight) return { top: 0, edge: 0.8 };
        if (rect.bottom + scrollY < maxScroll) return { top: maxScroll, edge: 0.2 };
        throw new Error("The article must provide room to scroll the scene out of view");
      });
      const moveOffscreen = async () => {
        await page.evaluate(top => scrollTo({ top, behavior: "instant" }), offscreen.top);
        await page.waitForFunction(() => {
          const rect = document.querySelector(".visual-story__stage").getBoundingClientRect();
          return rect.top >= innerHeight || rect.bottom <= 0;
        });
        await playing(false);
      };
      const moveTo = async (fraction) => {
        await stage.evaluate((element, position) => {
          const rect = element.getBoundingClientRect();
          scrollBy({ top: (rect.top + rect.bottom) / 2 - innerHeight * position, behavior: "instant" });
        }, fraction);
        await page.waitForFunction(position => {
          const rect = document.querySelector(".visual-story__stage").getBoundingClientRect();
          const center = (rect.top + rect.bottom) / 2 / innerHeight;
          const visibleHeight = Math.min(rect.bottom, innerHeight) - Math.max(rect.top, 0);
          return Math.abs(center - position) < 0.04 && visibleHeight >= Math.min(rect.height, innerHeight) * 0.25;
        }, fraction);
      };

      await moveOffscreen();
      await moveTo(offscreen.edge);
      await story.locator("xpath=ancestor::astro-island[@ssr]").waitFor({ state: "detached" });
      await playing(false);
      const initialFrame = await story.getAttribute("data-frame");
      await page.clock.fastForward(6500);
      assert.equal(await story.getAttribute("data-playing"), "false", `${viewport.width}: edge must not trigger autoplay`);
      assert.equal(await story.getAttribute("data-frame"), initialFrame);

      await moveTo(0.5);
      await playing(true);
      await page.clock.fastForward(6500);
      await page.waitForFunction(previous => document.querySelector(".visual-story").dataset.frame !== previous, initialFrame);

      await moveOffscreen();
      const pausedFrame = await story.getAttribute("data-frame");
      await page.clock.fastForward(13000);
      assert.equal(await story.getAttribute("data-frame"), pausedFrame);
      await moveTo(offscreen.edge);
      await page.clock.fastForward(6500);
      assert.equal(await story.getAttribute("data-playing"), "false", `${viewport.width}: reentry waits for center`);
      assert.equal(await story.getAttribute("data-frame"), pausedFrame);

      await moveTo(0.5);
      await playing(true);
      assert.equal(await story.getAttribute("data-frame"), pausedFrame);
      await page.clock.fastForward(6500);
      await page.waitForFunction(previous => document.querySelector(".visual-story").dataset.frame !== previous, pausedFrame);

      await moveOffscreen();
      await moveTo(0.2);
      await playing(false);
      const playButton = story.getByRole("button", { name: "자동 재생 시작" });
      await playButton.click();
      await playing(true);
      assert.ok(await stage.evaluate(element => (element.getBoundingClientRect().top + element.getBoundingClientRect().bottom) / 2 / innerHeight < 0.35), "manual playback must work before center alignment");
      await story.getByRole("button", { name: "자동 재생 일시 정지" }).click();
      await playing(false);
      const manualFrame = await story.getAttribute("data-frame");
      await moveTo(0.5);
      await page.clock.fastForward(6500);
      assert.equal(await story.getAttribute("data-playing"), "false", "manual pause must survive center reentry");
      assert.equal(await story.getAttribute("data-frame"), manualFrame);
    } finally {
      await page.close();
    }
  }
};

const checkDelayedFont = async (browser, origin) => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  try {
    await page.route("**/qa-delayed-font.woff2", async route => {
      await gate;
      await route.abort();
    });
    await page.addInitScript(() => {
      const font = new FontFace("qa-delayed", "url(/yeobaek/qa-delayed-font.woff2)");
      document.fonts.add(font);
      void font.load().catch(() => undefined);
    });
    await page.goto(base(origin) + "react/state-snapshot/", { waitUntil: "domcontentloaded" });
    const title = page.locator("h1#_top");
    const original = await title.textContent();
    assert.equal(await title.getAttribute("data-juliya-wrapped"), null);
    assert.equal(await page.evaluate(() => document.fonts.status), "loading");
    assert.ok(original?.trim().length > 0);
    assert.ok(await title.isVisible());
    release();
    await page.waitForFunction(() => document.fonts.status === "loaded");
    await page.locator("h1#_top[data-juliya-wrapped=true]").waitFor();
    assert.equal(await title.textContent(), original);
    for (const width of [375, 1440, 320, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      assert.equal(await title.textContent(), original);
      const bounds = await title.evaluate(element => ({ width: element.clientWidth, scroll: element.scrollWidth }));
      assert.ok(bounds.width > 0 && bounds.scroll <= bounds.width + 2);
    }
  } finally {
    release();
    await page.close();
  }
  const fallback = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 375, height: 667 } });
  try {
    await fallback.goto(base(origin) + "react/state-snapshot/");
    const title = fallback.locator("h1#_top");
    assert.equal(await title.textContent(), "상태를 바꿨는데 값이 그대로인 이유");
    assert.ok(await title.isVisible());
    assert.equal(await title.getAttribute("data-juliya-wrapped"), null);
  } finally {
    await fallback.close();
  }
};

const checkFixedWidthWrapping = async (browser, origin) => {
  const height = 900;
  const page = await browser.newPage({ viewport: { width: 1300, height } });
  const paragraph = page.locator("#qa-fixed-width-wrap[data-juliya-wrapped=true]");
  const text = { prefix: "Lead ", emphasis: "Wide link with words", suffix: " and other text 예제입니다." };
  try {
    await page.addInitScript(({ prefix, emphasis, suffix }) => {
      document.addEventListener("DOMContentLoaded", () => {
        const style = document.createElement("style");
        style.textContent = `
          #qa-fixed-width-wrap { width: 135px; font: 16px monospace; }
          #qa-fixed-width-wrap > strong:first-child { font-size: 26px; }
          @media (min-width: 1200px) {
            #qa-fixed-width-wrap > strong:first-child { font-size: 42px; }
          }
        `;
        document.head.append(style);
        const fixture = document.createElement("p");
        fixture.id = "qa-fixed-width-wrap";
        fixture.dataset.juliyaProse = "true";
        const strong = document.createElement("strong");
        strong.textContent = emphasis;
        fixture.append(prefix, strong, suffix);
        document.querySelector(".sl-markdown-content").prepend(fixture);
      }, { once: true });
    }, text);
    const url = base(origin) + "react/state-snapshot/";
    await page.goto(url);
    const emphasis = await paragraph.locator("strong").elementHandle();
    const before = await paragraph.evaluate(element => ({
      width: element.clientWidth,
      height: element.clientHeight,
      font: getComputedStyle(element.querySelector("strong")).fontSize,
      leadingBreak: element.querySelector("strong").previousElementSibling?.tagName,
    }));
    assert.equal(before.leadingBreak, "BR");
    assert.equal(before.font, "16px");

    await page.setViewportSize({ width: 1100, height });
    await page.waitForFunction(() => {
      const emphasis = document.querySelector("#qa-fixed-width-wrap > strong");
      return emphasis && getComputedStyle(emphasis).fontSize === "26px";
    }, null, { timeout: 3000 });
    assert.ok(await paragraph.locator("strong").evaluate((element, original) => element === original, emphasis));
    assert.equal(await paragraph.textContent(), text.prefix + text.emphasis + text.suffix);
    const after = await paragraph.boundingBox();
    assert.equal(after.width, before.width);
    assert.notEqual(after.height, before.height);
  } finally {
    await page.close();
  }
};

const checkDocumentLoading = async (browser, origin) => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" });
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  try {
    await page.goto(base(origin) + "css/stacking-context/");
    await page.locator("h1#_top[data-juliya-wrapped=true]").waitFor();
    await page.route("**/react/state-snapshot/", async (route) => {
      await gate;
      await route.continue();
    });
    await page.locator(".sidebar-content summary").filter({ hasText: "03 · React와 상태·데이터" }).click();
    await page.locator(".sidebar-content a[href$='/react/state-snapshot/']").click({ noWaitAfter: true });
    await page.locator(".main-pane[aria-busy=true] .document-loading").waitFor();
    assert.equal(await page.locator(".sidebar-pane[aria-busy=true], header[aria-busy=true]").count(), 0);
    release();
    await page.waitForURL("**/react/state-snapshot/");
    await page.getByRole("heading", { level: 1, name: "상태를 바꿨는데 값이 그대로인 이유" }).waitFor();
    await page.locator("h1#_top[data-juliya-wrapped=true]").waitFor();
    assert.equal(await page.locator(".main-pane[aria-busy=true], .document-loading").count(), 0);
    await page.locator("starlight-toc nav").getByRole("link", { name: "두 버튼을 눌러봅시다" }).click();
    await page.waitForURL(/state-snapshot\/#/);
    assert.equal(await page.locator(".main-pane[aria-busy=true], .document-loading").count(), 0);
  } finally {
    release();
    await page.close();
  }
};

export const runMotionNetworkAudit = async (browser, origin) => {
  await checkMotion(browser, origin);
  await checkCenteredPlayback(browser, origin);
  await auditInteractionScenes(browser, origin, process.env.LAYOUT_SCREENSHOT_DIR);
  await auditLandingHandwriting(browser, origin);
  await auditPublishedNavigation(browser, origin);
  await auditPublishedArticles(browser, origin);
  await checkDelayedFont(browser, origin);
  await checkFixedWidthWrapping(browser, origin);
  await checkDocumentLoading(browser, origin);
  console.log("motion, font fallback, fixed-width wrapping and document loading audit passed");
};

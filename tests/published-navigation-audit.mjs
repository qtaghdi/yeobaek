import assert from "node:assert/strict";
import { documentSections } from "../src/features/navigation/document-sections.mjs";

export const auditPublishedNavigation = async (browser, origin, screenshotDir) => {
  const base = origin + "/yeobaek/";
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" });
  try {
    await page.goto(base);
    const index = page.locator(".chapter-index");
    const articles = await index.locator("a").evaluateAll(links => links.map(link => new URL(link.href).pathname));
    const chapters = documentSections.flatMap(section => section.chapters);
    const routePath = route => "/yeobaek/" + route + "/";
    const featuredPages = chapter => chapter.featuredPages ?? chapter.pages.slice(0, 3);
    const expected = chapters.flatMap(chapter => {
      const featured = featuredPages(chapter);
      return [...featured, ...chapter.pages.filter(route => !featured.includes(route))].map(routePath);
    });
    assert.deepEqual(articles, expected);
    assert.deepEqual(await index.locator(".chapter-section > h3").allTextContents(), ["프론트엔드", "디자인", "개발과 운영", "백엔드", "AI"]);
    assert.match(await page.locator(".chapter-heading").textContent(), new RegExp(`${expected.length}개 글`));
    const shortcuts = page.getByRole("navigation", { name: "분야 바로가기" });
    assert.deepEqual(await shortcuts.getByRole("link").evaluateAll(links => links.map(link => link.hash)),
      documentSections.map(section => `#section-${section.id}`));
    const chapterLists = index.locator(".chapter");
    for (const [position, chapter] of chapters.entries()) {
      const chapterList = chapterLists.nth(position);
      const featured = featuredPages(chapter);
      assert.equal(featured.length, Math.min(3, chapter.pages.length), chapter.title);
      assert.equal(new Set(featured).size, featured.length, chapter.title);
      assert.ok(featured.every(route => chapter.pages.includes(route)), chapter.title);
      assert.deepEqual(await chapterList.getByRole("link").evaluateAll(links => links.map(link => new URL(link.href).pathname)),
        featured.map(routePath), chapter.title);
      assert.equal(await chapterList.locator("details").count(), chapter.pages.length > 3 ? 1 : 0, chapter.title);
    }

    const firstChapter = chapterLists.first();
    const summary = firstChapter.locator("summary");
    assert.ok(await firstChapter.evaluate(chapter => {
      const article = chapter.querySelector("li > a");
      const control = chapter.querySelector("summary");
      const textLeft = element => element.getBoundingClientRect().left + parseFloat(getComputedStyle(element).paddingLeft);
      return Math.abs(textLeft(article) - textLeft(control)) <= 1 &&
        getComputedStyle(control.parentElement).borderLeftWidth === "0px";
    }), "목차에서 펼치기와 글의 텍스트 시작점을 맞춘다");
    await summary.press("Enter");
    assert.equal(await firstChapter.getByRole("link").count(), chapters[0].pages.length);
    assert.equal(await summary.locator(".chapter-collapse").isVisible(), true);
    await summary.press("Space");
    assert.equal(await firstChapter.getByRole("link").count(), 3);
    assert.equal(await summary.locator(".chapter-expand").isVisible(), true);

    for (const [width, columns] of [[320, 1], [736, 1], [737, 2], [1007, 2], [1008, 3], [1280, 3]]) {
      await page.setViewportSize({ width, height: 900 });
      const geometry = await page.evaluate((columns) => {
        const gap = (first, second) => second.getBoundingClientRect().top - first.getBoundingClientRect().bottom;
        const title = document.querySelector(".hero h1");
        const tagline = document.querySelector(".hero .tagline");
        const sections = [...document.querySelectorAll(".chapter-section")];
        const chapters = [...sections[0].querySelectorAll(".chapter")];
        const description = chapters[0].querySelector("p");
        const original = description.textContent;
        description.textContent += " 설명이 길어서 두 줄 이상 이어지는 경우에도 장 제목과 첫 번째 글의 위치를 확인합니다.";
        const firstRow = chapters.slice(0, columns);
        const aligned = [
          ...[1, 2, 3].map(row => `.chapter-featured li:nth-child(${row}) > a`),
          ".chapter-extra > summary",
        ].every(selector => {
          const tops = firstRow.map(chapter => chapter.querySelector(selector).getBoundingClientRect().top);
          return Math.max(...tops) - Math.min(...tops) <= 1;
        });
        const overflow = sections.some(section => section.scrollWidth > section.clientWidth + 1);
        const introSpacing = gap(title, tagline) > 0 && gap(title, tagline) < gap(tagline, document.querySelector(".hero .actions"));
        description.textContent = original;
        return { aligned, overflow, introSpacing };
      }, columns);
      assert.deepEqual(geometry, { aligned: true, overflow: false, introSpacing: true }, width + "px");
    }
    await page.getByRole("link", { name: "글 둘러보기" }).click();
    await page.waitForURL(url => decodeURIComponent(url.hash) === "#목차");
    if (screenshotDir) await index.screenshot({ path: screenshotDir + "/index-desktop.png" });

    const labels = index.locator(".chapter-label > h4");
    await labels.first().and(page.locator("[data-juliya-wrapped]")).waitFor();
    assert.equal(await labels.and(page.locator("[data-juliya-wrapped]")).count(), await labels.count());
    assert.equal(await index.locator("a[data-juliya-wrapped]").count(), 0);
    const longLabel = labels.filter({ hasText: "컴포넌트와 디자인 시스템" });
    const originalTitle = await longLabel.textContent();
    await longLabel.evaluate(el => { el.style.inlineSize = "7rem"; });
    await longLabel.locator("br[data-kowrap-break]").first().waitFor({ state: "attached" });
    assert.equal(await longLabel.textContent(), originalTitle);
    await longLabel.evaluate(el => { el.style.removeProperty("inline-size"); });
    await longLabel.locator("br[data-kowrap-break]").first().waitFor({ state: "detached" });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(base);
    await page.getByRole("link", { name: "글 둘러보기" }).click();
    await page.waitForURL(url => decodeURIComponent(url.hash) === "#목차");
    await page.waitForFunction(() => {
      const header = document.querySelector("header.header").getBoundingClientRect();
      const toc = document.getElementById("목차").getBoundingClientRect();
      return toc.top >= header.bottom && toc.bottom <= innerHeight;
    });
    assert.ok(await index.evaluate(el => el.scrollWidth <= el.clientWidth + 2));
    if (screenshotDir) await page.screenshot({ path: screenshotDir + "/index-mobile.png" });
    await shortcuts.getByRole("link", { name: "백엔드" }).press("Enter");
    await page.waitForURL(url => url.hash === "#section-backend");
    await page.waitForFunction(() => {
      const header = document.querySelector("header.header").getBoundingClientRect();
      const target = document.getElementById("section-backend").getBoundingClientRect();
      return target.top >= header.bottom && target.bottom <= innerHeight;
    });
    const backendSection = index.locator(".chapter-section").filter({ has: page.locator("#section-backend") });
    const backendSummary = backendSection.locator("summary");
    await backendSummary.click();
    assert.equal(await backendSection.getByRole("link").count(), documentSections.find(section => section.id === "backend").chapters[0].pages.length);
    const designSection = index.locator(".chapter-section").filter({ has: page.locator("#section-design") });
    await designSection.locator(".chapter").first().locator("summary").click();
    const design = index.getByRole("link", { name: "디자인 토큰은 왜 필요할까?" });
    await design.click();
    await page.waitForURL("**/design-system/tokens/");

    const sidebar = page.locator(".sidebar-content");
    await page.locator("starlight-menu-button button").click();
    await sidebar.locator('a[aria-current="page"][href$="/design-system/tokens/"]').waitFor();
    await page.setViewportSize({ width: 1280, height: 900 });
    const outer = sidebar.locator(".top-level > li > details > summary").filter({ hasText: "개발과 운영" });
    const inner = sidebar.locator("summary").filter({ hasText: "06 · 아키텍처와 개발자 경험" });
    const open = summary => summary.locator("..").evaluate(el => el.open);
    assert.equal(await open(outer), true);
    assert.equal(await open(inner), false);
    await inner.press("Enter");
    assert.equal(await open(inner), true);
    await outer.press("Enter");
    assert.equal(await open(outer), false);
    assert.equal(await sidebar.getByRole("link", { name: "여백 소개" }).count(), 0);
    await sidebar.getByRole("link", { name: "재사용 가능한 컴포넌트의 API" }).click();
    await page.waitForURL("**/design-system/component-api/");
    assert.equal(await open(outer), false);
    await outer.press("Enter");
    assert.equal(await open(inner), true);
    await sidebar.getByRole("link", { name: "폴더 구조보다 중요한 모듈 경계" }).click();
    await page.waitForURL("**/architecture/module-boundaries/");
    await sidebar.locator('a[aria-current="page"][href$="/architecture/module-boundaries/"]').waitFor();
    const noScript = await browser.newPage({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false });
    try {
      await noScript.goto(base);
      const chapter = noScript.locator(".chapter-index .chapter").first();
      await chapter.locator("summary").click();
      await chapter.getByRole("link").nth(chapters[0].pages.length - 1).waitFor();
      assert.equal(await chapter.getByRole("link").count(), chapters[0].pages.length);
      await noScript.getByRole("navigation", { name: "분야 바로가기" }).getByRole("link", { name: "AI" }).click();
      await noScript.waitForURL(url => url.hash === "#section-ai");
    } finally {
      await noScript.close();
    }
    const animated = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: "no-preference" });
    try {
      await animated.goto(base);
      const motion = await animated.locator(".chapter-extra").first().evaluate(async details => {
        const summary = details.querySelector("summary");
        const list = details.querySelector("ul");
        const middle = () => {
          const animation = list.getAnimations()[0];
          animation.pause();
          animation.currentTime = 100;
          return animation;
        };
        const complete = animation => {
          const finished = new Promise(resolve => animation.addEventListener("finish", resolve, { once: true }));
          animation.finish();
          return finished;
        };
        summary.click();
        const enter = middle();
        const openingHeight = list.getBoundingClientRect().height;
        await complete(enter);
        const fullHeight = list.getBoundingClientRect().height;
        summary.click();
        middle();
        const closingHeight = list.getBoundingClientRect().height;
        const linksInert = list.inert;
        summary.click();
        await complete(middle());
        const reopened = details.open && !list.inert;
        summary.click();
        await complete(middle());
        return { openingHeight, fullHeight, closingHeight, linksInert, reopened, closed: !details.open };
      });
      assert.ok(motion.openingHeight > 0 && motion.openingHeight < motion.fullHeight, JSON.stringify(motion));
      assert.ok(motion.closingHeight > 0 && motion.closingHeight < motion.fullHeight, JSON.stringify(motion));
      assert.ok(motion.linksInert && motion.reopened && motion.closed, JSON.stringify(motion));
    } finally {
      await animated.close();
    }
    console.log("Published navigation, chapter shortcuts and disclosure, mobile menu and nested sidebar persistence passed");
  } finally {
    await page.close();
  }
};

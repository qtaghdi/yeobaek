import assert from "node:assert/strict";

const focusIs = locator => locator.evaluate(element => element === document.activeElement);
const settle = page => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
const position = page => page.evaluate(() => ({ url: location.href, x: scrollX, y: scrollY }));

const tooltipFor = async (page, trigger) => {
  const id = (await trigger.getAttribute("aria-describedby"))?.split(/\s+/).find(value => value.startsWith("yb-reference-tooltip-"));
  assert.ok(id, "reference tooltip should be connected");
  return page.locator("#" + id);
};

const assertWithinViewport = async (page, panel) => {
  const bounds = await panel.boundingBox();
  const viewport = page.viewportSize();
  assert.ok(bounds && bounds.x >= 0 && bounds.y >= 0 &&
    bounds.x + bounds.width <= viewport.width + 1 && bounds.y + bounds.height <= viewport.height + 1,
  "reference tooltip escaped the viewport");
};

const citationFor = page => page.locator(".sl-markdown-content a[data-reference-citation]").first();

const citationTarget = async (page, citation) => {
  const href = await citation.getAttribute("href");
  const id = await citation.getAttribute("id");
  assert.match(href, /^#user-content-fn-source-/);
  assert.ok(id);
  const note = page.locator('section[data-footnotes] li[id="' + href.slice(1) + '"]');
  const back = note.locator('a[data-footnote-backref][href="#' + id + '"]');
  assert.equal(await back.count(), 1);
  assert.ok(await note.locator("p > a[href^='https://'], p > a[href^='http://']").count());
  return { href, id, note, back };
};

const assertAtTarget = async (page, target, href) => {
  await page.waitForURL(url => url.hash === href);
  await target.waitFor();
  const deadline = Date.now() + 5000;
  let bounds;
  do {
    bounds = await target.evaluate(element => {
      const { top, bottom } = element.getBoundingClientRect();
      return { top, bottom, height: innerHeight, scroll: scrollY };
    });
    if (bounds.bottom > 0 && bounds.top < bounds.height) return;
    await new Promise(resolve => setTimeout(resolve, 50));
  } while (Date.now() < deadline);
  assert.fail(`Reference ${href} did not enter the viewport: ${JSON.stringify(bounds)}`);
};

export const auditReferencePreview = async (page) => {
  const citation = citationFor(page);
  const { href, id, note, back } = await citationTarget(page, citation);
  const summary = (await note.locator(".reference-note-summary").textContent()).trim();
  assert.equal(await citation.getAttribute("data-reference-summary"), summary);
  assert.equal(await citation.getAttribute("role"), null);
  assert.equal(await citation.locator("sup.reference-citation__number").count(), 1);
  assert.equal(await citation.locator("a").count(), 0);
  assert.ok(await citation.evaluate(anchor => {
    const label = anchor.querySelector(".reference-citation__label");
    const number = anchor.querySelector(".reference-citation__number");
    const range = document.createRange();
    range.selectNodeContents(label);
    const lastLine = [...range.getClientRects()].filter(rect => rect.width > 0).at(-1);
    const marker = number.getBoundingClientRect();
    return getComputedStyle(anchor).textDecorationLine === "none" &&
      getComputedStyle(label).textDecorationLine.includes("underline") &&
      getComputedStyle(number).textDecorationLine === "none" &&
      lastLine && marker.bottom > lastLine.top && marker.top < lastLine.bottom;
  }), "참고 링크 밑줄과 끝의 각주 번호가 같은 줄에서 읽힌다");

  await citation.hover();
  const tip = await tooltipFor(page, citation);
  await tip.waitFor();
  assert.equal(await tip.textContent(), summary);
  await assertWithinViewport(page, tip);
  assert.equal(await page.locator(".yb-tooltip:visible").count(), 1);
  await page.keyboard.press("Escape");
  await tip.waitFor({ state: "hidden" });
  await page.mouse.move(0, 0);
  await citation.focus();
  await tip.waitFor();
  await page.keyboard.press("Escape");
  await tip.waitFor({ state: "hidden" });
  assert.ok(await focusIs(citation));

  await settle(page);
  const before = await position(page);
  await citation.press("Enter");
  await assertAtTarget(page, note, href);
  await tip.waitFor({ state: "hidden" });
  assert.equal(await note.getAttribute("tabindex"), "-1");
  assert.ok((await position(page)).url !== before.url);
  assert.equal(await page.locator(".yb-reference-preview").count(), 0);

  await back.click();
  await assertAtTarget(page, citation, "#" + id);
  await page.keyboard.press("Escape");
  await citation.locator("sup").click();
  await assertAtTarget(page, note, href);
  await page.goBack();
  await assertAtTarget(page, citation, "#" + id);
  await page.keyboard.press("Escape");
};

export const auditReferenceFallback = async (browser, url) => {
  const page = await browser.newPage({ javaScriptEnabled: false, reducedMotion: "reduce" });
  try {
    await page.goto(url);
    const citation = citationFor(page);
    const { href, id, note, back } = await citationTarget(page, citation);
    assert.equal(await citation.getAttribute("role"), null);
    assert.ok(await citation.getAttribute("title"));
    await citation.click();
    await assertAtTarget(page, note, href);
    await back.click();
    await assertAtTarget(page, citation, "#" + id);
  } finally { await page.close(); }
};

export const auditReferenceTouch = async (browser, url) => {
  const page = await browser.newPage({ viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true, reducedMotion: "reduce", colorScheme: "dark" });
  try {
    await page.goto(url);
    const citation = citationFor(page);
    const { href, id, note, back } = await citationTarget(page, citation);
    await citation.tap();
    await assertAtTarget(page, note, href);
    assert.equal(await page.locator(".yb-reference-preview").count(), 0);
    await back.tap();
    await assertAtTarget(page, citation, "#" + id);
  } finally { await page.close(); }
};

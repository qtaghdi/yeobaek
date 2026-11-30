import assert from "node:assert/strict";

const focusIs = locator => locator.evaluate(element => element === document.activeElement);
const settle = page => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
const position = page => page.evaluate(() => ({ url: location.href, x: scrollX, y: scrollY }));

const tooltipFor = async (page, trigger) => {
  const id = (await trigger.getAttribute("aria-describedby"))?.split(/\s+/).find(value => value.startsWith("yb-reference-tooltip-"));
  assert.ok(id, "reference tooltip should be connected");
  return page.locator("#" + id);
};

const previewFor = async (page, citation) => {
  const id = await citation.getAttribute("aria-controls");
  assert.ok(id, "citation should control its preview");
  return page.locator("#" + id);
};

const assertWithinViewport = async (page, panel) => {
  const bounds = await panel.boundingBox();
  const viewport = page.viewportSize();
  assert.ok(bounds && bounds.x >= 0 && bounds.y >= 0 &&
    bounds.x + bounds.width <= viewport.width + 1 && bounds.y + bounds.height <= viewport.height + 1,
  "reference panel escaped the viewport");
};

export const auditReferencePreview = async (page) => {
  const ref = page.locator(".sl-markdown-content a[data-reference-summary]:not([data-footnote-ref]):not(section[data-footnotes] *)").first();
  await ref.hover();
  const refTip = await tooltipFor(page, ref);
  await refTip.waitFor();
  assert.equal(await refTip.textContent(), await ref.getAttribute("data-reference-summary"));
  await assertWithinViewport(page, refTip);
  await page.keyboard.press("Escape");
  await refTip.waitFor({ state: "hidden" });
  await page.mouse.move(0, 0);
  await ref.focus();
  await refTip.waitFor();
  await page.keyboard.press("Escape");
  await refTip.waitFor({ state: "hidden" });

  const citation = page.locator('[data-footnote-ref][role="button"]').first();
  const noteId = (await citation.getAttribute("href")).slice(1);
  const note = page.locator('section[data-footnotes] li[id="' + noteId + '"]');
  const source = note.locator("p > a");
  const summary = (await note.locator(".reference-note-summary").textContent()).trim();
  assert.equal(await citation.getAttribute("data-reference-summary"), summary);
  assert.equal(await note.locator("[data-footnote-backref]").count(), 0);

  await citation.hover();
  const citationTip = await tooltipFor(page, citation);
  await citationTip.waitFor();
  assert.equal(await citationTip.textContent(), summary);
  await assertWithinViewport(page, citationTip);
  await page.keyboard.press("Escape");
  await citationTip.waitFor({ state: "hidden" });
  await page.mouse.move(0, 0);
  await citation.focus();
  await citationTip.waitFor();
  await page.keyboard.press("Escape");
  await citationTip.waitFor({ state: "hidden" });
  assert.ok(await focusIs(citation));

  await settle(page);
  const before = await position(page);
  const preview = await previewFor(page, citation);
  const previewSource = preview.getByRole("link");
  const close = preview.getByRole("button", { name: "닫기" });

  const assertOpen = async () => {
    await preview.waitFor();
    assert.equal(await citation.getAttribute("aria-expanded"), "true");
    assert.equal(await preview.getAttribute("role"), "dialog");
    assert.equal(await preview.locator(".yb-reference-preview__title").textContent(), (await source.textContent()).trim());
    assert.equal(await preview.locator(".yb-reference-preview__summary").textContent(), summary);
    assert.equal(await previewSource.evaluate(element => element.href), await source.evaluate(element => element.href));
    assert.ok(await focusIs(previewSource));
    await assertWithinViewport(page, preview);
    await citationTip.waitFor({ state: "hidden" });
    assert.deepEqual(await position(page), before, "opening a citation must not move the document or URL");
  };
  const assertClosed = async (restoreFocus = true) => {
    await preview.waitFor({ state: "hidden" });
    assert.equal(await citation.getAttribute("aria-expanded"), "false");
    if (restoreFocus) assert.ok(await focusIs(citation));
    assert.deepEqual(await position(page), before, "closing a citation must not move the document or URL");
  };

  await citation.click();
  await assertOpen();
  await page.keyboard.press("Tab");
  assert.ok(await focusIs(close));
  await page.keyboard.press("Shift+Tab");
  assert.ok(await focusIs(previewSource));
  await page.keyboard.press("Escape");
  await assertClosed();

  await citation.press("Enter");
  await assertOpen();
  await page.keyboard.press("Shift+Tab");
  await assertClosed();

  await citation.press("Space");
  await assertOpen();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await assertClosed();

  await citation.press("Space");
  await assertOpen();
  await close.click();
  await assertClosed();

  await citation.press("Enter");
  await assertOpen();
  await page.mouse.click(1, 1);
  await assertClosed(false);
};

export const auditReferenceFallback = async (browser, url) => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  try {
    await page.goto(url);
    const citation = page.locator("[data-footnote-ref]").first();
    const href = await citation.getAttribute("href");
    assert.match(href, /^#user-content-fn-source-/);
    assert.equal(await citation.getAttribute("role"), null);
    assert.ok(await citation.getAttribute("title"));
    await citation.click();
    await page.waitForURL(target => target.hash === href);
    const note = page.locator("section[data-footnotes] li:target");
    await note.waitFor();
    assert.ok(await note.locator("p > a[href]").count());
  } finally { await page.close(); }
};

export const auditReferenceTouch = async (browser, url) => {
  const page = await browser.newPage({ viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true, reducedMotion: "reduce", colorScheme: "dark" });
  try {
    await page.goto(url);
    const citation = page.locator('[data-footnote-ref][role="button"]').first();
    await citation.scrollIntoViewIfNeeded();
    await settle(page);
    const before = await position(page);
    const preview = await previewFor(page, citation);
    await citation.tap();
    await preview.waitFor();
    await assertWithinViewport(page, preview);
    assert.ok(await preview.getByRole("link").isVisible());
    assert.deepEqual(await position(page), before);
    await preview.getByRole("button", { name: "닫기" }).tap();
    await preview.waitFor({ state: "hidden" });
    assert.deepEqual(await position(page), before);
    await citation.tap();
    await preview.waitFor();
    await page.touchscreen.tap(1, 1);
    await preview.waitFor({ state: "hidden" });
    assert.deepEqual(await position(page), before);
  } finally { await page.close(); }
};

import assert from "node:assert/strict";

export const auditProseSelection = async (browser, origin, engine, screenshotDir) => {
  const page = await browser.newPage({ viewport: { width: 390, height: 900 }, reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  try {
    await page.goto(origin + "language/async-requests/");
    await page.evaluate(() => document.fonts.ready);
    const paragraph = page.locator(".sl-markdown-content p").filter({ hasText: "취소는 불필요한 일을 멈추기 위한 수단입니다." });
    await paragraph.scrollIntoViewIfNeeded();
    await paragraph.locator("br[data-kowrap-break]").first().waitFor({ state: "attached" });
    const source = await paragraph.textContent();
    const readSelection = () => page.evaluate(() => {
      const selection = getSelection();
      const range = selection.getRangeAt(0);
      return {
        text: range.cloneContents().textContent,
        backward: !(selection.anchorNode === range.startContainer && selection.anchorOffset === range.startOffset),
        collapsed: selection.isCollapsed,
      };
    });
    const resize = async width => {
      const previous = await paragraph.locator("br[data-kowrap-break]").count();
      await page.setViewportSize({ width, height: 900 });
      await page.waitForFunction(({ text, previous }) => {
        const element = [...document.querySelectorAll(".sl-markdown-content p")].find(p => p.textContent === text);
        return element && element.querySelectorAll("br[data-kowrap-break]").length !== previous;
      }, { text: source, previous });
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      assert.equal(await paragraph.textContent(), source, engine + ": resize must preserve source text");
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2));
    };

    // A reverse pointer drag crosses generated breaks and the real strong element.
    const points = await paragraph.evaluate(element => {
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      const nodes = [];
      while (walker.nextNode()) if (walker.currentNode.length) nodes.push(walker.currentNode);
      const point = (node, offset, side) => {
        const range = document.createRange();
        range.setStart(node, offset);
        range.setEnd(node, offset + 1);
        const rect = range.getBoundingClientRect();
        return { x: side === "left" ? rect.left + 1 : rect.right - 1, y: (rect.top + rect.bottom) / 2 };
      };
      return { start: point(nodes[0], 2, "left"), end: point(nodes.at(-1), nodes.at(-1).length - 2, "right") };
    });
    await page.mouse.move(points.end.x, points.end.y);
    await page.mouse.down();
    await page.mouse.move(points.start.x, points.start.y, { steps: 20 });
    await page.mouse.up();
    const backward = await readSelection();
    assert.ok(backward.backward && !backward.collapsed && backward.text.length > 60 && source.includes(backward.text));
    if (screenshotDir) await paragraph.screenshot({ path: `${screenshotDir}/prose-selection-390.png` });
    await resize(1280);
    if (screenshotDir) await paragraph.screenshot({ path: `${screenshotDir}/prose-selection-1280.png` });
    assert.deepEqual(await readSelection(), backward, engine + ": reverse pointer selection must survive reflow");

    await paragraph.evaluate(element => getSelection().selectAllChildren(element));
    const forward = await readSelection();
    assert.equal(forward.text, source);
    await resize(390);
    assert.deepEqual(await readSelection(), forward, engine + ": full paragraph selection must survive reflow");

    await paragraph.evaluate(element => {
      const previous = element.previousElementSibling;
      const previousText = document.createTreeWalker(previous, NodeFilter.SHOW_TEXT).nextNode();
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      let lastText;
      while (walker.nextNode()) if (walker.currentNode.length) lastText = walker.currentNode;
      getSelection().setBaseAndExtent(previousText, 3, lastText, lastText.length - 1);
    });
    const across = await readSelection();
    assert.ok(!across.collapsed && across.text.includes(source.slice(0, -1)));
    await resize(1280);
    assert.deepEqual(await readSelection(), across, engine + ": selection crossing a prose boundary must survive reflow");
    await resize(320);
    if (screenshotDir) await paragraph.screenshot({ path: `${screenshotDir}/prose-selection-320.png` });
    assert.deepEqual(await readSelection(), across, engine + ": selection must survive narrow layout or CSS fallback");

    await page.evaluate(() => getSelection().removeAllRanges());
    await resize(390);
    assert.equal(await page.evaluate(() => getSelection().rangeCount), 0, engine + ": resize must not create a selection");
    assert.deepEqual(errors, []);
    console.log(engine + ": real article pointer selection, full and cross-prose ranges survived responsive reflow");
  } finally { await page.close(); }
};

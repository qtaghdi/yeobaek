import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import assert from "node:assert/strict";
import references from "../src/features/references/reference-catalog.mjs";
import { remarkReferenceNotes, rehypeReferenceNotes } from "../src/features/references/reference-notes.mjs";

test("external citation summaries cover all current Markdown sources", () => {
  const docs = fileURLToPath(new URL("../src/content/docs/", import.meta.url));
  const used = new Set();
  for (const file of readdirSync(docs, { recursive: true })) {
    if (!/\.mdx?$/.test(file)) continue;
    const source = readFileSync(join(docs, file), "utf8");
    const prose = source.replace(/```[\s\S]*?```/g, "");
    for (const match of prose.matchAll(/\]\((https?:\/\/[^)\s]+)\)/g)) {
      const url = match[1];
      used.add(url);
      assert.ok(references[url]?.summary, `${file}: ${url}`);
    }
  }
  assert.ok(used.size > 100);
});

test("a citation receives a tooltip and repeated URLs share a footnote", () => {
  const url = "https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting/Event_bubbling";
  const link = () => ({ type: "link", url, children: [{ type: "text", value: "MDN" }] });
  const tree = { type: "root", children: [{ type: "paragraph", children: [link(), link(), { type: "link", url: "../internal/", children: [] }] }] };
  remarkReferenceNotes()(tree);
  const [first, ref, second, refAgain, internal] = tree.children[0].children;
  assert.equal(first.title, references[url].summary);
  assert.equal(second.title, first.title);
  assert.equal(ref.identifier, refAgain.identifier);
  assert.equal(internal.url, "../internal/");
  assert.equal(tree.children.length, 2);
  assert.equal(tree.children[1].type, "footnoteDefinition");
  assert.equal(tree.children[1].children[0].children[0].url, url);
  assert.equal(tree.children[1].children[1].children[0].value, references[url].summary);
});

test("generated references keep source links while omitting repeated back links", () => {
  const url = "https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting/Event_bubbling";
  const heading = { type: "element", tagName: "h2", properties: { id: "footnote-label" }, children: [{ type: "text", value: "Footnotes" }] };
  const link = { type: "element", tagName: "a", properties: { href: url }, children: [] };
  const backref = (href) => ({ type: "element", tagName: "a", properties: { href, dataFootnoteBackref: "" }, children: [] });
  const manualBackref = backref("#user-content-fnref-note");
  const summary = { type: "element", tagName: "p", children: [link, backref("#user-content-fnref-source-1"), backref("#user-content-fnref-source-1-2")] };
  const section = { type: "element", tagName: "section", properties: { dataFootnotes: "" }, children: [heading, summary, manualBackref] };
  rehypeReferenceNotes()({ type: "root", children: [section] });
  assert.equal(heading.children[0].value, "참고 자료");
  assert.deepEqual(summary.children, [link]);
  assert.equal(link.properties.href, url);
  assert.equal(link.properties.dataReferenceSummary, references[url].summary);
  assert.equal(section.children[2], manualBackref);
});

test("references without catalog titles use authored link text or URL", () => {
  const url = "https://support.apple.com/guide/safari/keyboard-shortcuts-and-gestures-cpsh003/mac";
  const title = "Safari 키보드 단축키";
  const createTree = (children) => ({
    type: "root", children: [{ type: "paragraph", children: [{ type: "link", url, children }] }],
  });
  const tree = createTree([{ type: "strong", children: [{ type: "text", value: title }] }]);
  remarkReferenceNotes()(tree);
  assert.equal(tree.children[1].children[0].children[0].children[0].value, title);
  const emptyTree = createTree([{ type: "text", value: "  " }]);
  remarkReferenceNotes()(emptyTree);
  assert.equal(emptyTree.children[1].children[0].children[0].children[0].value, url);
});


test("repeated citation numbers receive the generated note summary and keep their fallback anchor", () => {
  const url = "https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting/Event_bubbling";
  const href = "#user-content-fn-source-1";
  const citation = (id, target) => ({ type: "element", tagName: "a", properties: { id, href: target, dataFootnoteRef: "" }, children: [] });
  const first = citation("user-content-fnref-source-1", href);
  const again = citation("user-content-fnref-source-1-2", href);
  const manual = citation("user-content-fnref-note", "#user-content-fn-note");
  const sourceLink = { type: "element", tagName: "a", properties: { href: url }, children: [] };
  const note = { type: "element", tagName: "li", properties: { id: href.slice(1) }, children: [
    { type: "element", tagName: "p", children: [sourceLink] },
  ] };
  const section = { type: "element", tagName: "section", properties: { dataFootnotes: "" }, children: [
    { type: "element", tagName: "ol", children: [note] },
  ] };
  rehypeReferenceNotes()({ type: "root", children: [first, again, manual, section] });
  for (const link of [first, again]) {
    assert.equal(link.properties.dataReferenceSummary, references[url].summary);
    assert.equal(link.properties.title, references[url].summary);
    assert.equal(link.properties.href, href);
  }
  assert.equal(manual.properties.dataReferenceSummary, undefined);
  assert.equal(sourceLink.properties.href, url);
});

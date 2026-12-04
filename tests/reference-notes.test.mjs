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


test("generated reference unifies link and number while preserving exact return anchors", () => {
  const url = "https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting/Event_bubbling";
  const href = "#user-content-fn-source-1";
  const node = (tagName, properties, children = []) => ({ type: "element", tagName, properties, children });
  const text = value => ({ type: "text", value });
  const id = "user-content-fnref-source-1";
  const citation = refId => node("sup", {}, [node("a", { id: refId, href, dataFootnoteRef: "", ariaDescribedBy: ["footnote-label"] }, [text("1")])]);
  const original = () => node("a", { href: url, title: "old" }, [node("strong", {}, [text("MDN")])]);
  const first = node("p", {}, [original(), citation(id), text(" 본문")]);
  const second = node("p", {}, [original(), citation(id + "-2")]);
  const heading = node("h2", { id: "footnote-label" }, [text("Footnotes")]);
  const sourceLink = node("a", { href: url }, [text("MDN")]);
  const summary = references[url].summary;
  const backref = refId => node("a", { href: "#" + refId, dataFootnoteBackref: "" }, [text("↩")]);
  const manual = backref("user-content-fnref-note");
  const note = node("li", { id: href.slice(1) }, [node("p", {}, [sourceLink]), node("p", { className: ["reference-note-summary"] }, [text(summary), backref(id), backref(id + "-2"), backref(id + "-3"), manual])]);
  const section = node("section", { dataFootnotes: "" }, [heading, node("ol", {}, [note])]);
  const unrelated = node("a", { href: "../internal/" }, [text("내부 글")]);
  rehypeReferenceNotes()({ type: "root", children: [first, second, unrelated, section] });
  assert.equal(first.children.length, 2);
  assert.equal(second.children.length, 1);
  for (const [index, paragraph] of [first, second].entries()) {
    const link = paragraph.children[0];
    assert.equal(link.tagName, "a");
    assert.equal(link.properties.href, href);
    assert.equal(link.properties.id, index ? id + "-2" : id);
    assert.equal(link.properties.dataReferenceSummary, summary);
    assert.equal(link.properties.dataReferenceCitation, "");
    assert.equal(link.properties.ariaLabel, "MDN 참고 자료 1");
    assert.deepEqual(link.properties.ariaDescribedBy, ["footnote-label"]);
    const [label, joiner, number] = link.children;
    assert.deepEqual(label.properties.className, ["reference-citation__label"]);
    assert.equal(label.children[0].tagName, "strong");
    assert.equal(joiner.value, "\u2060");
    assert.equal(number.tagName, "sup");
    assert.equal(number.children[0].value, "1");
  }
  assert.equal(unrelated.properties.href, "../internal/");
  assert.equal(heading.children[0].value, "참고 자료");
  assert.equal(sourceLink.properties.href, url);
  assert.equal(sourceLink.properties.dataReferenceSummary, undefined);
  assert.equal(note.properties.tabIndex, -1);
  assert.equal(note.children[1].children[1], manual);
  assert.deepEqual(note.children[2].children.map(link => link.properties.href), ["#" + id, "#" + id + "-2"]);
});


test("percent-encoded sources are unified by their generated note instead of a catalog lookup", () => {
  const url = "https://velog.io/@qtaghdi/Auth%EA%B0%80-%EC%89%BD%EB%8B%A4";
  const href = "#user-content-fn-source-1";
  const node = (tagName, properties, children = []) => ({ type: "element", tagName, properties, children });
  const text = value => ({ type: "text", value });
  const citation = node("a", { id: "user-content-fnref-source-1", href, dataFootnoteRef: "" }, [text("1")]);
  const paragraph = node("p", {}, [node("a", { href: url }, [text("벨로그")]), node("sup", {}, [citation])]);
  const summary = node("p", { className: ["reference-note-summary"] }, [text("설명"), node("a", { href: "#user-content-fnref-source-1", dataFootnoteBackref: "" }, [text("↩")])]);
  const note = node("li", { id: href.slice(1) }, [node("p", {}, [node("a", { href: url })]), summary]);
  rehypeReferenceNotes()({ type: "root", children: [paragraph, node("section", { dataFootnotes: "" }, [node("ol", {}, [note])])] });
  assert.equal(paragraph.children.length, 1);
  assert.equal(citation.properties.dataReferenceSummary, "설명");
  assert.equal(note.children[2].children[0].properties.href, "#user-content-fnref-source-1");
});

import test from "node:test";
import assert from "node:assert/strict";
import { createArticleMarkdown } from "../src/features/discovery/article-markdown.mjs";
import { articleSchema, serializeSchema, createSitemap, createLlmsIndex, articleUrl, markdownUrl } from "../src/features/discovery/content-discovery.mjs";

const id = "browser/events";
const data = { title: "클릭 이벤트", description: "이벤트 전파" };
const dates = { created: "2026-11-01", updated: "2026-11-30" };

test("Markdown preserves fenced code and relative links, removes interactive markup", () => {
  const code = ["```jsx", '<ExampleFrame label="code">', "  <Demo />", "</ExampleFrame>", "```"].join("\n");
  const body = ['import Demo from "src/demo";', "", "본문 [다른 글](../../css/cascade/)", "", '<ExampleFrame label="실험">', "  <Demo client:load />", "</ExampleFrame>", "", code].join("\n");
  const markdown = createArticleMarkdown({ id, data, dates, body });
  assert.ok(markdown.includes(code));
  assert.ok(markdown.includes("[다른 글](../../css/cascade/)"));
  assert.ok(markdown.includes(`[실험 (웹 문서에서 확인)](${articleUrl(id)})`));
  assert.doesNotMatch(markdown, /import Demo|client:load/);
});

test("structured data and indexes use the same URL and dates", () => {
  const article = { id, data, dates };
  const schema = articleSchema(id, data, dates);
  assert.equal(schema.datePublished, dates.created);
  assert.equal(schema.dateModified, dates.updated);
  assert.equal(schema.mainEntityOfPage["@id"], articleUrl(id));
  assert.ok(!serializeSchema({ title: "</script>" }).includes("<"));
  assert.ok(createSitemap([article]).includes(`<loc>${articleUrl(id)}</loc><lastmod>${dates.updated}</lastmod>`));
  assert.ok(createLlmsIndex([article]).includes(markdownUrl(id)));
  assert.ok(!("datePublished" in articleSchema(id, data, null)));
});

test("Markdown converts every column of a multi-column diagram", () => {
  const body = '<ArticleDiagram\n  caption="설명"\n  columns={[\n    {"label": "첫 단계", "entries": ["입력"]},\n    {"label": "두 번째", "entries": ["결과"]},\n  ]}\n/>';
  const markdown = createArticleMarkdown({ id, data, dates, body });
  assert.ok(markdown.includes("설명"));
  assert.ok(markdown.includes("- 첫 단계: 입력"));
  assert.ok(markdown.includes("- 두 번째: 결과"));
});

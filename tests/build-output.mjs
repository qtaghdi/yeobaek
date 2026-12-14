import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { articleDates, newestArticles } from "../src/features/navigation/article-dates.mjs";
import { documentSections } from "../src/features/navigation/document-sections.mjs";

const dist = fileURLToPath(new URL("../dist/", import.meta.url));
const docs = fileURLToPath(new URL("../src/content/docs/", import.meta.url));
const requiredRoutes = [
  "accessibility/focus-ring",
  "accessibility/semantic-controls",
  "accessibility/tab-order",
  "accessibility/dialog-focus",
  "accessibility/disabled-state",
  "css/stacking-context",
  "css/flex-overflow",
  "css/cascade",
  "css/viewport",
  "css/scrollbar",
  "css/text-wrap",
  "browser/events",
  "browser/storage",
  "browser/layout-observation",
  "language/type-runtime",
  "language/async-requests",
  "react/state-snapshot",
  "react/controlled-input",
  "react/effects",
  "react/state-location",
  "react/query-keys",
  "design/visual-hierarchy",
  "design/loading-states",
  "design/feedback",
  "design-system/tokens",
  "design-system/component-api",
  "design-system/compatibility",
  "architecture/module-boundaries",
  "architecture/monorepo",
  "architecture/testing",
  "architecture/delivery",
  "css/rendering-strategies",
  "react/server-state",
  "react/error-handling",
  "react/auth-lifecycle",
  "design-system/why-design-system",
  "design/team-balance"
];
const visualRoutes = ["browser/events", "accessibility/focus-ring", "accessibility/tab-order", "accessibility/dialog-focus", "css/text-wrap", "react/server-state", "design/loading-states", "integrations/apple-music-presence", "integrations/docx-dropdown-choice", "backend/workbook-revisions"];

const read = (path) => readFile(join(dist, path), "utf8");
const sourceRoutes = (await readdir(docs, { recursive: true }))
  .filter(path => /\.mdx?$/.test(path))
  .map(path => path.replace(/\.mdx?$/, "").replace(/(^|\/)index$/, "$1").replace(/\/$/, ""));
for (const route of new Set([...requiredRoutes, ...sourceRoutes])) {
  await read(route === "404" ? "404.html" : join(route, "index.html"));
}
for (const route of visualRoutes) {
  assert.ok((await read(join(route, "index.html"))).includes("visual-story__stage"), route);
}
for (const route of ["ai/review-ci-gating", "architecture/monorepo", "backend/error-grouping", "design-system/why-design-system", "react/auth-lifecycle"]) {
  const page = await read(join(route, "index.html"));
  assert.match(page, /<figure class="article-diagram[^>]*>[\s\S]+?<figcaption[^>]*>[^<]+<\/figcaption>/, route);
}
const musicPage = await read("integrations/apple-music-presence/index.html");
const screenshot = musicPage.match(/<img src="\/yeobaek\/([^"]+discord-apple-music[^"]+\.webp)"[^>]+alt="Discord 활동[^"]+"/);
assert.ok(screenshot, "Apple Music screenshot with alternative text");
await read(screenshot[1]);
const unavailableReference = /https:\/\/github\.com\/oddmash\/vertactics\/(?:issues\/(?:67|82)|pull\/83|commit\/90a6784ae34eb3735382ae70b65603dfacef2298)\b/i;
for (const route of sourceRoutes) {
  const page = await read(route === "404" ? "404.html" : join(route, "index.html"));
  assert.doesNotMatch(page, unavailableReference, `${route}: 공개 글에서 접근할 수 없는 참고 자료`);
  assert.ok(!page.includes('title="Copy to clipboard"'), `${route}: 코드 복사 버튼의 한국어 라벨`);
  if (page.includes("expressive-code")) {
    assert.ok(!page.includes('data-copied="Copied!"'), `${route}: 복사 결과의 한국어 메시지`);
  }
  const notes = page.match(/<section data-footnotes[^>]*>[\s\S]*?<\/section>/)?.[0];
  if (notes) {
    assert.doesNotMatch(page, /참고 자료 요약|<h2[^>]*id="참고-자료"/, `${route}: 참고 자료 제목 중복`);
    const entries = [...notes.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/g)].map(match => match[1]);
    if (route === "language/async-requests") {
      for (const entry of entries) {
        assert.match(entry, /data-footnote-backref/, `${route}: 모든 참고 자료에 본문 복귀 링크`);
      }
    }
    const urls = entries.map(entry => {
      const links = [...entry.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>/g)].filter(match => !match[0].includes("data-footnote-backref"));
      assert.equal(links.length, 1, `${route}: 항목마다 링크 하나`);
      const title = entry.match(/<a\b[^>]*>([\s\S]*?)<\/a>/)?.[1].replace(/<[^>]*>/g, "").trim();
      assert.ok(title && !/^(undefined|null)$/i.test(title), `${route}: 참고 자료 제목 누락 (${links[0][1]})`);
      assert.match(entry, /<\/a><\/p>\s*<p class="reference-note-summary">[^<]+<\/p>/, `${route}: 링크 아래 설명`);
      return links[0][1];
    });
    assert.equal(new Set(urls).size, urls.length, `${route}: 참고 자료 URL 중복`);
    const body = page.slice(page.indexOf('class="sl-markdown-content"'), page.indexOf(notes));
    const citations = [...body.matchAll(/<a\b[^>]*data-reference-citation[^>]*>/g)].map(match => match[0]);
    for (const citation of citations) {
      const href = citation.match(/href="([^"]+)"/)?.[1];
      const id = citation.match(/\bid="([^"]+)"/)?.[1];
      assert.ok(href?.startsWith("#user-content-fn-source-") && id, route);
      assert.ok(notes.includes(`id="${href.slice(1)}"`), route);
      assert.ok(notes.includes(`href="#${id}"`), route);
    }
    for (const url of urls.filter(url => url.startsWith("https://"))) {
      assert.ok(![...body.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>/g)].some(match => match[1] === url), `${route}: 중복 외부 링크 ${url}`);
    }
  }
}
const textWrap = await read("css/text-wrap/index.html");
const authLifecycle = await read("react/auth-lifecycle/index.html");
assert.match(authLifecycle, /<td>확인 실패<\/td>\s*<td>세션 유효 여부를 알 수 없으므로 다시 확인할 수 있는 안내<\/td>/);
assert.match(authLifecycle, /<td>세션 없음 확인\(만료·로그아웃 포함\)<\/td>\s*<td>로그인 경로<\/td>/);
for (const status of [401, 403]) {
  assert.match(authLifecycle, new RegExp(`https://developer\\.mozilla\\.org/en-US/docs/Web/HTTP/Reference/Status/${status}`));
}
assert.match(textWrap, /<section data-footnotes[^>]*id="참고-자료"/);
assert.match(textWrap, /<section data-footnotes[\s\S]*?href="\.\.\/\.\.\/browser\/layout-observation\/"[\s\S]*?<\/section>/);
const codePage = await read("react/effects/index.html");
assert.ok(codePage.includes('title="코드 복사"'));
assert.ok(codePage.includes('data-copied="복사했습니다"'));
const catalog = documentSections.flatMap(section => section.chapters.flatMap(chapter => chapter.pages));
assert.deepEqual([...catalog].sort(), sourceRoutes.filter(route => route && route !== "404").sort(), "every public article belongs to exactly one chapter");
for (const route of catalog) {
  const page = await read(join(route, "index.html"));
  assert.match(page, /aria-label="관련 글"/, route);
  if (process.env.CI) {
    assert.match(page, /작성일\s*<time datetime="\d{4}-\d{2}-\d{2}"/, route);
    assert.match(page, /최종 수정일\s*<time datetime="\d{4}-\d{2}-\d{2}"/, route);
  }
}
const readme = await readFile(new URL("../README.md", import.meta.url), "utf8");
assert.deepEqual([...readme.matchAll(/https:\/\/qtaghdi\.github\.io\/yeobaek\/([^\s)]+)\/\)/g)].map(match => match[1]), catalog);
assert.equal(Number(readme.match(/현재 공개한 기술 글 (\d+)편/)?.[1]), catalog.length, "README 공개 글 수");
const home = await read("index.html");
assert.ok(!(await readdir(dist)).includes("start"));
const notFound = await read("404.html");
assert.ok(notFound.includes("찾으시는 페이지가 없어요"));
assert.match(notFound, /href="\/yeobaek\/"/);
assert.doesNotMatch(notFound, /http-equiv="refresh"/i);
assert.ok(!home.includes("여백 소개"));
assert.deepEqual([...home.matchAll(/<title>(.*?)<\/title>/g)].map(match => match[1]), ["여백"]);
assert.ok((await read("browser/events/index.html")).includes("<title>클릭 이벤트는 어디까지 전달될까? | 여백</title>"));
assert.ok(home.includes("/yeobaek/favicon.svg"));
assert.match(home, /class="archive-highlights"/);
assert.match(home, /id="latest-heading"[^>]*>최신 글/);
const latest = home.match(/<section class="archive-latest"[\s\S]*?<\/section>/)?.[0];
assert.ok(latest);
assert.doesNotMatch(latest, /<time\b/);
if (process.env.CI) {
  const expected = newestArticles(catalog.flatMap(id => {
    const dates = articleDates(id);
    return dates ? [{ id, ...dates }] : [];
  }));
  const links = [...latest.matchAll(/<a href="\.\/([^"]+)\/"/g)].map(match => match[1]);
  assert.equal(links.length, 3);
  assert.deepEqual(links, expected.map(article => article.id));
}
const index = JSON.parse(await read("search-index.json"));
assert.deepEqual(index.map(entry => entry.id), catalog, "search index follows the public article order");
const chapterById = new Map(documentSections.flatMap(section => section.chapters.flatMap(chapter => chapter.pages.map(id => [id, chapter.title]))));
assert.ok(index.every(entry => entry.category === chapterById.get(entry.id)), "search categories follow the public chapters");
assert.ok(index.every(entry => entry.url.startsWith("/yeobaek/") && entry.sections.length));
assert.ok(!(await readdir(dist)).includes("lab"));
console.log(`Verified ${sourceRoutes.length} document routes, search index and visual scenes.`);

const manifest = JSON.parse(await readFile(new URL("../package.json", import.meta.url), "utf8"));
assert.ok(!manifest.dependencies["@oddmash/ui"], "여백 UI 런타임은 독립적으로 유지");

const { articleUrl, markdownUrl } = await import("../src/features/discovery/content-discovery.mjs");
const sitemap = await read("sitemap.xml");
const llms = await read("llms.txt");
assert.deepEqual([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]), [articleUrl(""), ...catalog.map(articleUrl)]);
assert.deepEqual([...llms.matchAll(/\]\((https:\/\/qtaghdi\.github\.io\/yeobaek\/[^)]+\/index\.md)\)/g)].map(match => match[1]), catalog.map(markdownUrl));
assert.doesNotMatch(notFound, /application\/ld\+json/);
for (const id of catalog) {
  const page = await read(join(id, "index.html"));
  const markdown = await read(join(id, "index.md"));
  const canonicals = [...page.matchAll(/<link\b[^>]*rel="canonical"[^>]*>/g)];
  assert.equal(canonicals.length, 1, id);
  assert.ok(canonicals[0][0].includes(`href="${articleUrl(id)}"`), id);
  assert.match(page, /<article\b[^>]*class="sl-markdown-content"[^>]*aria-labelledby="_top"/, id);
  assert.match(page, /<main\b/, id);
  const alternate = [...page.matchAll(/<link\b[^>]*type="text\/markdown"[^>]*>/g)];
  assert.equal(alternate.length, 1, id);
  assert.ok(alternate[0][0].includes(markdownUrl(id)), id);
  const json = page.match(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/)?.[1];
  assert.ok(json, id);
  const schema = JSON.parse(json);
  assert.equal(schema["@type"], "BlogPosting", id);
  assert.equal(schema.url, articleUrl(id), id);
  assert.equal(schema.author.name, "박상민", id);
  assert.ok(markdown.startsWith(`# ${schema.headline}\n`), id);
  assert.ok(markdown.includes(articleUrl(id)), id);
  const dates = articleDates(id);
  if (dates) {
    assert.equal(schema.datePublished, dates.created, id);
    assert.equal(schema.dateModified, dates.updated, id);
    assert.ok(markdown.includes(`작성일: ${dates.created}`), id);
    assert.ok(markdown.includes(`최종 수정일: ${dates.updated}`), id);
    assert.ok(sitemap.includes(`<loc>${articleUrl(id)}</loc><lastmod>${dates.updated}</lastmod>`), id);
  }
}
assert.match(await read("accessibility/focus-ring/index.md"), /button:focus-visible \{/);
assert.match(await read("react/auth-lifecycle/index.md"), /anonymous · 세션 없음/);
assert.match(await read("integrations/apple-music-presence/index.md"), /Discord 활동에서 Apple Music 곡의 재생 위치/);
console.log(`Verified ${catalog.length} public Markdown documents, canonicals, structured data, sitemap and llms index.`);


const { shareImageUrl } = await import("../src/features/discovery/content-discovery.mjs");
const { shareWidth, shareHeight } = await import("../src/features/discovery/share-card.mjs");
const sharp = (await import("sharp")).default;
const shareImages = new Set();
for (const id of ["", ...catalog]) {
  const page = await read(id ? join(id, "index.html") : "index.html");
  const head = page.match(/<head>[\s\S]*?<\/head>/i)?.[0];
  assert.ok(head, id);
  const getMeta = key => {
    const matching = [...head.matchAll(/<meta\b[^>]*>/g)].map(match => match[0]).filter(tag => tag.includes(`property="${key}"`) || tag.includes(`name="${key}"`));
    assert.equal(matching.length, 1, `${id}: ${key} must occur exactly once`);
    return matching[0].match(/content="([^"]*)"/)?.[1];
  };
  const imageUrl = shareImageUrl(id);
  assert.equal(getMeta("og:image"), imageUrl, id);
  assert.equal(getMeta("og:image:secure_url"), imageUrl, id);
  assert.equal(getMeta("og:image:type"), "image/png", id);
  assert.equal(getMeta("og:image:width"), String(shareWidth), id);
  assert.equal(getMeta("og:image:height"), String(shareHeight), id);
  assert.equal(getMeta("og:type"), id ? "article" : "website", id);
  assert.equal(getMeta("og:url"), articleUrl(id), id);
  assert.equal(getMeta("og:site_name"), "여백", id);
  assert.equal(getMeta("twitter:image"), imageUrl, id);
  assert.equal(getMeta("twitter:card"), "summary_large_image", id);
  assert.ok(getMeta("og:title"), id);
  assert.ok(getMeta("og:description"), id);
  assert.ok(getMeta("og:image:alt"), id);
  assert.ok(!shareImages.has(imageUrl), id);
  shareImages.add(imageUrl);
  const path = new URL(imageUrl).pathname.replace(/^\/yeobaek\//, "");
  const png = await sharp(join(dist, path)).metadata();
  assert.equal(png.format, "png", id);
  assert.equal(png.width, shareWidth, id);
  assert.equal(png.height, shareHeight, id);
}
assert.equal((await readdir(join(dist, "og"), { recursive: true })).filter(path => path.endsWith(".png")).length, catalog.length + 1);
console.log(`Verified ${shareImages.size} unique public share images and social metadata.`);

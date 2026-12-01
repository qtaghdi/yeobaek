import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import sharp from "sharp";
import { shareCard, shareMetadata, shareWidth, shareHeight } from "../src/features/discovery/share-card.mjs";
import { renderShareCard, fitShareTitle } from "../src/features/discovery/render-share-card.mjs";

test("share cards use canonical URLs and chapter-specific metadata", () => {
  const card = shareCard("browser/events", { title: "클릭 이벤트는 어디까지 전달될까?", description: "이벤트 전파" });
  assert.equal(card.category, "웹 플랫폼과 접근성");
  assert.equal(card.topic, "01");
  assert.equal(card.image, "https://qtaghdi.github.io/yeobaek/og/browser/events/index.png");
  const tags = Object.fromEntries(shareMetadata(card).map(([, key, value]) => [key, value]));
  assert.equal(tags["og:type"], "article");
  assert.equal(tags["og:url"], card.url);
  assert.equal(tags["og:image:alt"], card.alt);
  assert.equal(tags["twitter:image"], card.image);
  assert.equal(tags["twitter:card"], "summary_large_image");
  assert.equal(shareCard("").topic, "home");
  assert.equal(Object.fromEntries(shareMetadata(shareCard("")).map(([, key, value]) => [key, value]))["og:type"], "website");
});

test("PNG renderer fits Korean and mixed-script titles and produces distinct cards", async () => {
  const logo = await readFile(new URL("../src/assets/brand/lockup-light.svg", import.meta.url), "utf8");
  const first = await renderShareCard(shareCard("browser/events", {
    title: "클릭 이벤트는 어디까지 전달될까?",
    description: "이벤트 전파와 기본 동작 취소의 차이.",
  }), logo);
  const second = await renderShareCard(shareCard("react/effects", {
    title: "React의 useEffect에서 비동기 요청을 처리할 때 어떤 문제가 생길까요? & <cleanup>",
    description: "취소와 정리 함수가 필요한 이유를 실제 사례로 설명합니다.",
  }), logo);
  for (const png of [first, second]) {
    const metadata = await sharp(png).metadata();
    assert.equal(metadata.format, "png");
    assert.equal(metadata.width, shareWidth);
    assert.equal(metadata.height, shareHeight);
    assert.ok(png.length > 5000);
  }
  assert.notDeepEqual(first, second);
});


test("share title keeps Korean eojeol intact and balances two lines", async () => {
  const title = "클릭 이벤트는 어디까지 전달될까?";
  const result = await fitShareTitle(title);
  assert.ok(result.lines);
  assert.deepEqual(result.lines.join(" "), title);
  assert.ok(result.lines.some(line => line.includes("전달될까?")));
  if (result.lines.length === 2) {
    assert.ok(result.lines.every(line => line.length >= 5));
  }
  assert.deepEqual((await fitShareTitle("여백")).lines, ["여백"]);
});

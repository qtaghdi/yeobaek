import { articleUrl } from "./content-discovery.mjs";

const attribute = (markup, name) => markup.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1];
const mediaLink = (url, title) => `[${title} (웹 문서에서 확인)](${url})`;

const convertProse = (source, url) => source
  .replace(/^import\s+[^\n]+;\s*$/gm, "")
  .replace(/<ExampleFrame\b[\s\S]*?<\/ExampleFrame>/g, markup =>
    mediaLink(url, attribute(markup, "label") ?? "조작 예제"))
  .replace(/<VisualStory\b[^>]*\/>/g, () => mediaLink(url, "시각 예제"))
  .replace(/<ArticleDiagram\b[\s\S]*?\/>/g, markup => {
    const caption = attribute(markup, "caption");
    const columns = markup.match(/columns=\{(\[[\s\S]*?\])\s*\}/)?.[1];
    const items = columns ? JSON.parse(columns.replace(/,\s*\]/g, "]")) : [];
    return [caption, ...items.map(column => `- ${column.label}: ${column.entries.join("; ")}`), "", mediaLink(url, "도식")].filter(value => value !== undefined).join("\n");
  })
  .replace(/<figure>\s*<img\b[^>]*\/>\s*<figcaption>([\s\S]*?)<\/figcaption>\s*<\/figure>/g, (markup, caption) =>
    [attribute(markup, "alt"), caption, mediaLink(url, "이미지")].filter(Boolean).join("\n\n"));

export const createArticleMarkdown = ({ id, data, body, dates }) => {
  if (!body) throw new Error(`Markdown 본문이 없습니다: ${id}`);
  const url = articleUrl(id);
  const sections = [];
  let fence = null;
  let buffer = [];
  const flush = (code) => {
    const text = buffer.join("\n");
    sections.push(code ? text : convertProse(text, url));
    buffer = [];
  };
  for (const line of body.split("\n")) {
    const marker = line.match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
    if (!fence && marker) {
      flush(false);
      fence = marker[1];
      buffer.push(line);
    } else if (fence && marker && marker[1][0] === fence[0] && marker[1].length >= fence.length && !marker[2].trim()) {
      buffer.push(line);
      flush(true);
      fence = null;
    } else buffer.push(line);
  }
  flush(Boolean(fence));
  return [
    `# ${data.title}`,
    "",
    `원본: ${url}`,
    "작성자: 박상민",
    ...(dates ? [`작성일: ${dates.created}`, `최종 수정일: ${dates.updated}`] : []),
    "",
    sections.join("\n").trim(),
    "",
  ].join("\n");
};

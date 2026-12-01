import { URL } from "node:url";
import { documentSections } from "../navigation/document-sections.mjs";

export const siteUrl = "https://qtaghdi.github.io/yeobaek/";
export const siteTitle = "여백";
export const author = { "@type": "Person", name: "박상민", url: "https://github.com/qtaghdi" };
export const publicArticleIds = documentSections.flatMap(section => section.chapters.flatMap(chapter => chapter.pages));
export const isPublicArticle = id => publicArticleIds.includes(id);
export const articleUrl = id => new URL(id ? id + "/" : "", siteUrl).href;
export const markdownUrl = id => new URL("index.md", articleUrl(id)).href;
export const shareImageUrl = id => new URL(`og/${id || "home"}/index.png`, siteUrl).href;

export const articleSchema = (id, data, dates) => ({
  "@context": "https://schema.org",
  "@type": "BlogPosting",
  headline: data.title,
  description: data.description,
  inLanguage: "ko",
  image: shareImageUrl(id),
  url: articleUrl(id),
  mainEntityOfPage: { "@type": "WebPage", "@id": articleUrl(id) },
  author,
  isPartOf: { "@type": "Blog", name: siteTitle, url: siteUrl },
  ...(dates && { datePublished: dates.created, dateModified: dates.updated }),
});

export const serializeSchema = value => JSON.stringify(value).replace(/</g, "\\u003c");

const xml = value => value.replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[char]);
export const createSitemap = articles => [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  `  <url><loc>${xml(siteUrl)}</loc></url>`,
  ...articles.map(({ id, dates }) => `  <url><loc>${xml(articleUrl(id))}</loc>${dates ? `<lastmod>${dates.updated}</lastmod>` : ""}</url>`),
  "</urlset>",
  "",
].join("\n");

const label = value => value.replaceAll("\\", "\\\\").replaceAll("[", "\\[").replaceAll("]", "\\]");
export const createLlmsIndex = articles => {
  const byId = new Map(articles.map(article => [article.id, article]));
  return [
    "# 여백",
    "",
    "> 직접 써본 기술과 만들면서 겪은 일을 기록하는 한국어 기술 블로그입니다.",
    "",
    "각 글의 Markdown은 본문과 코드, 참고 링크를 제공합니다. 실습 및 시각 자료의 원본과 정확한 인용 링크는 웹 문서에서 확인할 수 있습니다.",
    "",
    `- [공개 목차](${siteUrl}#목차)`,
    `- [Sitemap](${new URL("sitemap.xml", siteUrl)})`,
    "",
    ...documentSections.flatMap(section => section.chapters.flatMap(chapter => [
      `## ${chapter.number} · ${chapter.title}`,
      "",
      ...chapter.pages.filter(id => byId.has(id)).map(id => {
        const { data } = byId.get(id);
        return `- [${label(data.title)}](${markdownUrl(id)}): ${data.description ?? ""} 원본: ${articleUrl(id)}`;
      }),
      "",
    ])),
  ].join("\n");
};

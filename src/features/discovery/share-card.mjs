import { documentSections } from "../navigation/document-sections.mjs";
import { articleUrl, shareImageUrl, siteTitle } from "./content-discovery.mjs";

export const shareWidth = 1200;
export const shareHeight = 630;
export const homeDescription = "직접 써본 기술과 만들면서 겪은 일을 기록하는 개인 블로그입니다.";

export const shareCard = (id, data = {}) => {
  const section = documentSections.find(section => section.chapters.some(chapter => chapter.pages.includes(id)));
  const chapter = section?.chapters.find(chapter => chapter.pages.includes(id));
  const title = id ? data.title : siteTitle;
  const description = (id && data.description?.trim()) || homeDescription;
  return {
    id,
    title,
    description,
    section: section?.title ?? "기술 블로그",
    category: chapter?.title ?? "아는 것과 이해하는 것 사이",
    topic: chapter?.number ?? "home",
    url: articleUrl(id),
    image: shareImageUrl(id),
    alt: id ? `여백 · ${title}` : "여백, 한국어 기술 블로그",
  };
};

export const shareMetadata = card => [
  ["property", "og:title", card.title],
  ["property", "og:description", card.description],
  ["property", "og:type", card.id ? "article" : "website"],
  ["property", "og:site_name", siteTitle],
  ["property", "og:locale", "ko_KR"],
  ["property", "og:url", card.url],
  ["property", "og:image", card.image],
  ["property", "og:image:secure_url", card.image],
  ["property", "og:image:type", "image/png"],
  ["property", "og:image:width", String(shareWidth)],
  ["property", "og:image:height", String(shareHeight)],
  ["property", "og:image:alt", card.alt],
  ["name", "twitter:card", "summary_large_image"],
  ["name", "twitter:title", card.title],
  ["name", "twitter:description", card.description],
  ["name", "twitter:image", card.image],
  ["name", "twitter:image:alt", card.alt],
];

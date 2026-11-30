import { getCollection } from "astro:content";
import { articleDates } from "src/features/navigation/article-dates.mjs";
import { publicArticleIds } from "./content-discovery.mjs";

export const getPublicArticles = async () => {
  const entries = await getCollection("docs", ({ data }) => !data.draft);
  const byId = new Map(entries.map(entry => [entry.id, entry]));
  return publicArticleIds.map(id => {
    const entry = byId.get(id);
    if (!entry) throw new Error(`공개 목차의 글을 찾을 수 없습니다: ${id}`);
    return { ...entry, dates: articleDates(id) };
  });
};

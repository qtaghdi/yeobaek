import type { APIRoute } from "astro";
import { getPublicArticles } from "src/features/discovery/public-articles";
import { createArticleMarkdown } from "src/features/discovery/article-markdown.mjs";

export const prerender = true;
export const getStaticPaths = async () => (await getPublicArticles()).map(article => ({
  params: { slug: article.id },
  props: { markdown: createArticleMarkdown(article) },
}));

export const GET: APIRoute = ({ props }) => new Response(props.markdown, {
  headers: { "Content-Type": "text/markdown; charset=utf-8" },
});

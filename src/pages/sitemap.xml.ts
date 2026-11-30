import type { APIRoute } from "astro";
import { getPublicArticles } from "src/features/discovery/public-articles";
import { createSitemap } from "src/features/discovery/content-discovery.mjs";

export const prerender = true;
export const GET: APIRoute = async () => new Response(createSitemap(await getPublicArticles()), {
  headers: { "Content-Type": "application/xml; charset=utf-8" },
});

import type { APIRoute } from "astro";
import { getPublicArticles } from "src/features/discovery/public-articles";
import { createLlmsIndex } from "src/features/discovery/content-discovery.mjs";

export const prerender = true;
export const GET: APIRoute = async () => new Response(createLlmsIndex(await getPublicArticles()), {
  headers: { "Content-Type": "text/plain; charset=utf-8" },
});

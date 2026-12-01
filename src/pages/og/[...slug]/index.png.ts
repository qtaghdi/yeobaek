import type { APIRoute } from "astro";
import { getPublicArticles } from "src/features/discovery/public-articles";
import { shareCard } from "src/features/discovery/share-card.mjs";
import { renderShareCard } from "src/features/discovery/render-share-card.mjs";
import logo from "src/assets/brand/lockup-light.svg?raw";

export const prerender = true;

export const getStaticPaths = async () => [
  { params: { slug: "home" }, props: { card: shareCard("") } },
  ...(await getPublicArticles()).map(({ id, data }) => ({
    params: { slug: id },
    props: { card: shareCard(id, data) },
  })),
];

export const GET: APIRoute = async ({ props }) => new Response(
  new Uint8Array(await renderShareCard(props.card, logo)),
  { headers: { "Content-Type": "image/png" } },
);

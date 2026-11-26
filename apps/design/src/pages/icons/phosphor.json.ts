import type { APIRoute } from "astro";
import { tableText } from "@/site/icon-data";

export const prerender = true;

/**
 * Every Phosphor icon's drawing, as the theme ships it. The Icons page fetches it the first time someone filters or
 * asks for all of them: it is 1.8 MB, a quarter of that compressed, and most visits never need it.
 */
export const GET: APIRoute = () =>
  new Response(tableText, {
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=86400" },
  });

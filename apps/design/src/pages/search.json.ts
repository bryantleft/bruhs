import type { APIRoute } from "astro";
import { searchIndex } from "@/site/load";

export const prerender = true;

/** Everything search knows, as one file. The page fetches it the first time someone reaches for search. */
export const GET: APIRoute = () =>
  new Response(JSON.stringify(searchIndex), {
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=300" },
  });

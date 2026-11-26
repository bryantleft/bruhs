import type { APIRoute } from "astro";
import license from "@bruhs/theme/icons/LICENSE-phosphor.txt?raw";

export const prerender = true;

/**
 * Phosphor's license, as the theme ships it beside the table. The site serves the drawings, and the MIT license asks
 * that its notice travel with them, so it is served beside them here too, and the Icons page links to it.
 */
export const GET: APIRoute = () =>
  new Response(license, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=86400" },
  });

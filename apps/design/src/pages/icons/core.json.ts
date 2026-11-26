import type { APIRoute } from "astro";
import { symbols, table } from "@/site/icon-data";
import { coreTable } from "@/site/icons";

export const prerender = true;

/**
 * The core icons' rows of the table. The Icons page draws them at 16 itself. It fetches this when a larger size is
 * chosen, which needs the regular cut, and search fetches it to draw the icons it finds.
 */
export const GET: APIRoute = () =>
  new Response(JSON.stringify(coreTable({ phosphor: table, core: symbols })), {
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=300" },
  });

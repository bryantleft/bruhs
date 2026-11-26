import type { APIRoute } from "astro";
import { own, symbols, table } from "@/site/icon-data";
import { drawnIcons } from "@/site/icons";

export const prerender = true;

/**
 * The core icons, each as it is drawn at 16, 20 and 24. The Icons page draws them at 16 itself. It fetches this when a
 * larger size is chosen, and search fetches it to draw the icons it finds.
 */
export const GET: APIRoute = () =>
  new Response(JSON.stringify(drawnIcons({ phosphor: table, bruhs: own }, Object.keys(symbols))), {
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=300" },
  });

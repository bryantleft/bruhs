import type { APIRoute } from "astro";
import { own, symbols, table } from "@/site/icon-data";
import { drawnIcons, FACE_ICONS, FRUIT_ICONS } from "@/site/icons";

export const prerender = true;

/**
 * The icons the Icons page draws itself, each as it is drawn at 16, 20 and 24: the core list, then the Bruh's faces and
 * the fruits. The page draws them at 16 with no file. It fetches this when a larger size is chosen, and search fetches
 * it to draw the icons it finds.
 */
export const GET: APIRoute = () =>
  new Response(JSON.stringify(drawnIcons({ phosphor: table, bruhs: own }, [...Object.keys(symbols), ...FACE_ICONS, ...FRUIT_ICONS])), {
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=300" },
  });

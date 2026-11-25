/**
 * Keeps the sidebar's mark on the page being read. The router keeps the sidebar in place while it swaps the rest of
 * the page, which keeps its scroll and the reader's place in it, so the mark does not arrive with the new page: the
 * page coming in says which link it is, and the mark is moved to that link.
 */
import { onPage } from "@/scripts/page";
import type { TransitionBeforeSwapEvent } from "astro:transitions/client";

const CURRENT = '[data-sidebar] a[aria-current="page"]';

document.addEventListener("astro:before-swap", (event) => {
  const next = (event as TransitionBeforeSwapEvent).newDocument.querySelector(CURRENT)?.getAttribute("href");
  for (const link of document.querySelectorAll(CURRENT)) link.removeAttribute("aria-current");
  if (!next) return;
  for (const link of document.querySelectorAll<HTMLAnchorElement>("[data-sidebar] a")) if (link.getAttribute("href") === next) link.setAttribute("aria-current", "page");
});

/** A page far down the list is brought into view, in the sidebar's own scroll and nowhere else. */
function reveal(): void {
  const link = document.querySelector<HTMLElement>(CURRENT);
  const column = link?.closest<HTMLElement>("[data-sidebar-column]");
  if (!link || !column) return;
  const box = column.getBoundingClientRect();
  const at = link.getBoundingClientRect();
  if (at.top < box.top || at.bottom > box.bottom) column.scrollTop += at.top - box.top - (box.height - at.height) / 2;
}

onPage(reveal);

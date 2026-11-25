/**
 * Runs a script's start for the page on show, and again for each page the router brings in.
 *
 * On a first visit the router's own `astro:page-load` waits for the window's load, and so for every font. Until then
 * the theme switch would show Dark on a light page and a group of rows would have no tab stop. A module script runs
 * as soon as the document is parsed, so the start happens then, and the event is used for the pages that follow.
 */
export function onPage(start: () => void): void {
  // The router swaps in a new body for each page, so the body tells one page from the next.
  let started: HTMLElement | undefined;
  const run = (): void => {
    if (started === document.body) return;
    started = document.body;
    start();
  };
  document.addEventListener("astro:page-load", run);
  run();
}

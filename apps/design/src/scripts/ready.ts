/**
 * Marks the page once its script has run. The mark in the head, `data-js`, only says that script is allowed: it is
 * set before paint, so that nothing flashes. This one says the bundle arrived and ran, which a stale address after
 * a deploy or a blocked request can prevent. The plain list of pages at the page's foot is hidden on this mark and
 * no other, so the dock's link still leads somewhere when the bundle is missing.
 */
const mark = (): void => {
  document.documentElement.dataset.ready = "";
};

mark();
// The router replaces what <html> carries with each page it brings in.
document.addEventListener("astro:after-swap", mark);

export {};

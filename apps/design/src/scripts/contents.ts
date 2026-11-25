/**
 * Marks the section in view in the contents column. The list is plain links without this, so it only adds the mark.
 * Bound on every page load, since the router swaps the page without a reload.
 */

function bind(): void {
  const links = [...document.querySelectorAll<HTMLAnchorElement>("[data-contents] a[href^='#']")];
  const headings = [...document.querySelectorAll<HTMLElement>("[data-page-main] [data-heading]")];
  if (!links.length || !headings.length || !("IntersectionObserver" in window)) return;
  const byId = new Map(links.map((link) => [decodeURIComponent(link.hash.slice(1)), link]));

  /** The last heading that has passed the top third of the window is the section being read. */
  const mark = (): void => {
    let current = headings[0];
    for (const heading of headings) if (heading.getBoundingClientRect().top <= window.innerHeight / 3) current = heading;
    for (const link of links) link.removeAttribute("aria-current");
    byId.get(current.id)?.setAttribute("aria-current", "location");
  };

  const observer = new IntersectionObserver(mark, { rootMargin: "0px 0px -66% 0px", threshold: [0, 1] });
  for (const heading of headings) observer.observe(heading);
  mark();
  document.addEventListener("astro:before-swap", () => observer.disconnect(), { once: true });
}

document.addEventListener("astro:page-load", bind);

// This file is a module, so its names are its own.
export {};

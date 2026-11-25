/**
 * Lets the keyboard into a block that scrolls sideways: a wide table, or code with a long line. Such a block can be
 * scrolled from the keyboard only if it, or something in it, can take focus. Giving every code block a place in the
 * Tab order would add dozens of stops to a page for the sake of the few that overflow, so only those get one, and
 * they give it up when the window grows wide enough to show them whole.
 */
const CANDIDATES = "[data-page-main] :is(pre, [data-scroll])";
const FOCUSABLE = "a[href], button, input, select, textarea, summary, [tabindex]";

function settle(box: HTMLElement): void {
  const overflows = /auto|scroll/.test(getComputedStyle(box).overflowX) && box.scrollWidth > box.clientWidth + 1;
  // Something inside that takes focus already brings the keyboard in.
  const needs = overflows && !box.querySelector(FOCUSABLE);
  if (needs === box.hasAttribute("data-scroll-focus")) return;
  box.toggleAttribute("data-scroll-focus", needs);
  // A box with a name, such as a table's, is announced by it. Code is read as it stands.
  const name = box.dataset.scroll;
  if (needs) {
    box.tabIndex = 0;
    if (name) {
      box.setAttribute("role", "group");
      box.setAttribute("aria-label", name);
    }
  } else {
    box.removeAttribute("tabindex");
    if (name) {
      box.removeAttribute("role");
      box.removeAttribute("aria-label");
    }
  }
}

function bind(): void {
  if (!("ResizeObserver" in window)) return;
  // A block is measured when it is first laid out and whenever its width changes, such as when its fold opens.
  const observer = new ResizeObserver((entries) => {
    for (const entry of entries) settle(entry.target as HTMLElement);
  });
  for (const box of document.querySelectorAll<HTMLElement>(CANDIDATES)) observer.observe(box);
  document.addEventListener("astro:before-swap", () => observer.disconnect(), { once: true });
}

document.addEventListener("astro:page-load", bind);

// This file is a module, so its names are its own.
export {};

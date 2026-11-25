/**
 * A page's filter. It narrows the page's rows and shades to those whose name, value or use holds every word typed.
 * A row that doesn't match is hidden. A shade that doesn't match is dimmed, since a band with holes in it is no
 * longer a scale; a band with no match at all is hidden. A section left with nothing is hidden with it.
 */
import { matches } from "@/site/match";

function apply(query: string): void {
  const items = [...document.querySelectorAll<HTMLElement>("[data-page-main] [data-filter]")];
  let shown = 0;
  for (const item of items) {
    const fits = matches(query, item.dataset.filter ?? "");
    if (fits) shown += 1;
    if (item.hasAttribute("data-shade")) item.toggleAttribute("data-dimmed", !fits);
    else item.hidden = !fits;
  }
  for (const band of document.querySelectorAll<HTMLElement>("[data-band]")) band.hidden = !band.querySelector("[data-filter]:not([data-dimmed])");
  for (const section of document.querySelectorAll<HTMLElement>("[data-page-main] section[aria-labelledby]")) {
    // Only a section made of items: one with prose alone has nothing to filter and stays.
    if (!section.querySelector("[data-filter]")) continue;
    section.hidden = ![...section.querySelectorAll<HTMLElement>("[data-filter]")].some((item) => !item.hidden && !item.hasAttribute("data-dimmed"));
  }
  const count = document.querySelector<HTMLElement>("[data-filter-count]");
  if (count) count.textContent = query.trim() ? `${shown} of ${items.length}` : "";
}

document.addEventListener("input", (event) => {
  if (event.target instanceof HTMLInputElement && event.target.matches("[data-filter-input]")) apply(event.target.value);
});

document.addEventListener("keydown", (event) => {
  const field = event.target instanceof HTMLInputElement && event.target.matches("[data-filter-input]") ? event.target : null;
  if (!field || event.key !== "Escape") return;
  // Escape clears what was typed. With nothing typed, it leaves the field.
  if (field.value) {
    field.value = "";
    apply("");
  } else field.blur();
  event.preventDefault();
});

// A field the browser refilled on going back still filters.
document.addEventListener("astro:page-load", () => {
  const field = document.querySelector<HTMLInputElement>("[data-filter-input]");
  if (field?.value) apply(field.value);
});

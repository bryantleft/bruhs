/**
 * A page's filter. It narrows the page's rows and shades to those whose name, value or use holds every word typed.
 * A row that doesn't match is hidden, all of it: where the words sit on one part of a row, the row says so with
 * `data-filter-row`. A shade that doesn't match is dimmed, since a band with holes in it is no longer a scale; a band
 * with no match at all is hidden. A section or a group left with nothing is hidden with it.
 */
import { onPage } from "@/scripts/page";
import { matches } from "@/site/match";

function apply(query: string): void {
  const items = [...document.querySelectorAll<HTMLElement>("[data-page-main] [data-filter]")];
  const left = new Set<HTMLElement>();
  for (const item of items) {
    const fits = matches(query, item.dataset.filter ?? "");
    if (fits) left.add(item);
    if (item.hasAttribute("data-shade")) item.toggleAttribute("data-dimmed", !fits);
    else (item.closest<HTMLElement>("[data-filter-row]") ?? item).hidden = !fits;
  }
  // A band, a section or a group made of items goes when none of them is left. One with prose alone has nothing to
  // filter and stays.
  for (const box of document.querySelectorAll<HTMLElement>("[data-page-main] :is(section[aria-labelledby], [data-filter-group])")) {
    const inside = [...box.querySelectorAll<HTMLElement>("[data-filter]")];
    if (inside.length) box.hidden = !inside.some((item) => left.has(item));
  }
  const count = document.querySelector<HTMLElement>("[data-filter-count]");
  if (count) count.textContent = query.trim() ? `${left.size} of ${items.length}` : "";
  // The keyboard layer keeps a tab stop on a row that is still there.
  document.dispatchEvent(new CustomEvent("bruhs:filtered"));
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
onPage(() => {
  const field = document.querySelector<HTMLInputElement>("[data-filter-input]");
  if (field?.value) apply(field.value);
});

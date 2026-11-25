/**
 * The keyboard layer: the keys in the bar, arrows between the rows and shades of a group, and the bar itself.
 * One listener on `document`, so it survives the router swapping the page. What a key means and where an arrow
 * goes are decided in `src/site/keys.ts`.
 */
import { currentFormat, copyOf, offeredFormats, setFormat } from "@/scripts/copy";
import { KEYS_KEY, remember, remembered } from "@/site/appearance";
import { nextFormat } from "@/site/formats";
import { actionFor, neighbour } from "@/site/keys";

function storage(): Storage | undefined {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

const singleKeys = (): boolean => remembered(storage(), KEYS_KEY) !== "off";
const TEXT = "input:not([type=checkbox], [type=radio], [type=range], [type=button], [type=submit]), textarea, select, [contenteditable]";

function targetOf(element: Element | null): "text" | "demo" | "other" {
  if (element?.closest(TEXT)) return "text";
  return element?.closest("[data-demo-preview], dialog[open]") ? "demo" : "other";
}

/** The items of a group an arrow can land on: on the page, not filtered out. */
function reachable(group: Element): HTMLElement[] {
  return [...group.querySelectorAll<HTMLElement>("[data-copy]")].filter((item) => !item.hasAttribute("data-dimmed") && item.offsetParent !== null);
}

function move(key: string, from: HTMLElement): boolean {
  const group = from.closest("[data-rove]");
  if (!group) return false;
  const items = reachable(group);
  const index = items.indexOf(from);
  if (index < 0) return false;
  const to = items[neighbour(key, index, items.map((item) => item.getBoundingClientRect()))];
  if (to && to !== from) to.focus();
  return true;
}

const ARROWS = new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End"]);

document.addEventListener("keydown", (event) => {
  const target = event.target instanceof HTMLElement ? event.target : null;

  // Arrows act only from a row, a shade or the filter. Anywhere else they scroll the page, as they always have.
  if (target && ARROWS.has(event.key) && !event.metaKey && !event.ctrlKey && !event.altKey) {
    if (target.matches("[data-filter-input]") && event.key === "ArrowDown") {
      const first = [...document.querySelectorAll("[data-page-main] [data-rove]")].flatMap(reachable)[0];
      if (first) {
        first.focus();
        event.preventDefault();
      }
      return;
    }
    if (target.matches("[data-rove] [data-copy]") && move(event.key, target)) event.preventDefault();
    return;
  }

  const action = actionFor({
    key: event.key,
    meta: event.metaKey,
    ctrl: event.ctrlKey,
    alt: event.altKey,
    shift: event.shiftKey,
    target: targetOf(target),
    singleKeys: singleKeys(),
    hasFilter: Boolean(document.querySelector("[data-filter-input]")),
  });
  if (!action) return;
  event.preventDefault();
  switch (action) {
    case "search":
      document.dispatchEvent(new CustomEvent("bruhs:open-search"));
      break;
    case "filter": {
      const field = document.querySelector<HTMLInputElement>("[data-filter-input]");
      field?.focus();
      field?.select();
      break;
    }
    case "format-next":
    case "format-previous":
      setFormat(nextFormat(currentFormat(), offeredFormats(), action === "format-next" ? 1 : -1));
      break;
    case "theme":
      document.dispatchEvent(new CustomEvent("bruhs:next-theme"));
      break;
    case "previous-page":
    case "next-page":
      document.querySelector<HTMLAnchorElement>(`[data-neighbours] a[rel="${action === "next-page" ? "next" : "prev"}"]`)?.click();
      break;
    case "keys":
      document.querySelector<HTMLDialogElement>("[data-keys-dialog]")?.showModal();
      break;
  }
});

/** One tab stop for a group: its first item, or the one last focused. */
function tabStops(): void {
  for (const group of document.querySelectorAll("[data-page-main] [data-rove]")) {
    const items = [...group.querySelectorAll<HTMLElement>("[data-copy]")];
    items.forEach((item, index) => {
      item.tabIndex = index === 0 ? 0 : -1;
    });
  }
}

const title = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);
const bar = (name: string): HTMLElement | null => document.querySelector<HTMLElement>(`[data-bar-${name}]`);

function showFormat(): void {
  const label = document.querySelector(`[data-set-format="${currentFormat()}"]`)?.textContent?.trim();
  const slot = bar("format");
  if (slot) slot.textContent = label || "Class";
}

document.addEventListener("focusin", (event) => {
  const item = event.target instanceof HTMLElement ? event.target.closest<HTMLElement>("[data-rove] [data-copy]") : null;
  const slot = bar("copy");
  if (slot) slot.textContent = item ? (copyOf(item) ?? "") : "";
  if (!item) return;
  for (const other of item.closest("[data-rove]")?.querySelectorAll<HTMLElement>("[data-copy]") ?? []) other.tabIndex = other === item ? 0 : -1;
});

document.addEventListener("bruhs:format", () => {
  showFormat();
  const focused = document.activeElement instanceof HTMLElement ? document.activeElement.closest<HTMLElement>("[data-rove] [data-copy]") : null;
  const slot = bar("copy");
  if (slot && focused) slot.textContent = copyOf(focused) ?? "";
});

document.addEventListener("bruhs:theme", (event) => {
  const slot = bar("theme");
  if (slot) slot.textContent = title((event as CustomEvent<{ theme: string }>).detail.theme);
});

document.addEventListener("change", (event) => {
  const box = event.target instanceof HTMLInputElement && event.target.matches("[data-single-keys]") ? event.target : null;
  if (box) remember(storage(), KEYS_KEY, box.checked ? null : "off");
});

document.addEventListener("astro:page-load", () => {
  tabStops();
  showFormat();
  const box = document.querySelector<HTMLInputElement>("[data-single-keys]");
  if (box) box.checked = singleKeys();
  // The key beside K is Command on an Apple keyboard and Control elsewhere.
  if (!/Mac|iPhone|iPad/.test(navigator.platform)) for (const cap of document.querySelectorAll("[data-mod-key]")) cap.textContent = "Ctrl";
});

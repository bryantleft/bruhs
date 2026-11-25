/**
 * The phone's dock: its first part opens the sheet of pages, and its last a menu of the page's copy formats.
 * Listeners sit on `document`, so they survive the router swapping the page.
 */
import { onPage } from "@/scripts/page";
import { currentFormat, offeredFormats } from "@/scripts/copy";
import { FORMAT_LABELS, type FormatId } from "@/site/formats";

const sheet = (): HTMLDialogElement | null => document.querySelector<HTMLDialogElement>("[data-pages-sheet]");
const menu = (): HTMLElement | null => document.querySelector<HTMLElement>("[data-format-menu]");
const opener = (): HTMLElement | null => document.querySelector<HTMLElement>("[data-open-formats]");

/** A format's name on this page: its toolbar's own word for it, such as OKLCH. */
function labelOf(format: FormatId): string {
  return document.querySelector(`[data-toolbar] [data-set-format="${format}"]`)?.textContent?.trim() || FORMAT_LABELS[format];
}

function showFormat(): void {
  const label = document.querySelector("[data-dock-format-label]");
  if (label) label.textContent = labelOf(currentFormat());
}

function closeMenu(): void {
  const list = menu();
  if (!list || list.hidden) return;
  list.hidden = true;
  opener()?.setAttribute("aria-expanded", "false");
}

function openMenu(): void {
  const list = menu();
  if (!list) return;
  const chosen = currentFormat();
  const check = document.querySelector<HTMLTemplateElement>("[data-format-check]");
  list.replaceChildren(
    ...offeredFormats().map((format) => {
      const item = document.createElement("button");
      item.type = "button";
      item.className = "menu-item min-h-11";
      item.setAttribute("role", "menuitemradio");
      item.setAttribute("aria-checked", String(format === chosen));
      // `copy.ts` hears this press and keeps the choice.
      item.dataset.setFormat = format;
      item.textContent = labelOf(format);
      if (format === chosen && check) item.append(check.content.cloneNode(true));
      return item;
    }),
  );
  list.hidden = false;
  opener()?.setAttribute("aria-expanded", "true");
  list.querySelector<HTMLElement>('[aria-checked="true"]')?.focus();
}

function showTab(name: string): void {
  for (const tab of document.querySelectorAll<HTMLElement>("[data-sheet-tab]")) tab.setAttribute("aria-pressed", String(tab.dataset.sheetTab === name));
  for (const panel of document.querySelectorAll<HTMLElement>("[data-sheet-panel]")) panel.hidden = panel.dataset.sheetPanel !== name;
}

document.addEventListener("click", (event) => {
  const target = event.target instanceof Element ? event.target : null;
  if (!target) return;
  const pages = target.closest("[data-open-pages]");
  if (pages) {
    // With script the link opens the sheet. Without it, it goes to the list at the foot of the page.
    event.preventDefault();
    showTab("pages");
    sheet()?.showModal();
    return;
  }
  if (target.closest("[data-open-formats]")) return menu()?.hidden ? openMenu() : closeMenu();
  const tab = target.closest<HTMLElement>("[data-sheet-tab]");
  if (tab) return showTab(tab.dataset.sheetTab ?? "pages");
  // A jump to a section, or a press on the backdrop, puts the sheet away.
  if (target.closest("[data-sheet-jump]") || target === sheet()) sheet()?.close();
  closeMenu();
});

document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || menu()?.hidden !== false) return;
  closeMenu();
  opener()?.focus();
});

document.addEventListener("bruhs:format", showFormat);
onPage(showFormat);

/**
 * The Icons page: the size its icons are drawn at, the rest of Phosphor, fetched when it is asked for, and what a
 * tile copies. Listeners sit on `document`, so they survive the router swapping the page.
 *
 * A tile copies what it shows. Its class and markup come from its name and the size it is drawn at, and its SVG and
 * path data are read back from the drawing on the screen, so the four can't disagree.
 */
import { dataUrl, svgOf } from "@bruhs/theme/icons/table.mjs";
import { onPage } from "@/scripts/page";
import { ICON_SIZE_KEY, remember, remembered } from "@/site/appearance";
import { ICON_SIZES, type IconSize, type IconTable, iconCopies, readMask } from "@/site/icons";

function storage(): Storage | undefined {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

/** A stored size, or 16 for anything else. */
function readSize(stored: unknown): IconSize {
  return ICON_SIZES.find((size) => String(size) === String(stored)) ?? 16;
}

const chosenSize = (): IconSize => readSize(remembered(storage(), ICON_SIZE_KEY));

/** A table of drawings at an address, fetched once. A failure is forgotten, so the next try fetches again. */
const fetched = new Map<string, Promise<IconTable>>();
function tableAt(url: string): Promise<IconTable> {
  if (!fetched.has(url)) {
    fetched.set(
      url,
      fetch(url).then((response) => {
        if (!response.ok) throw new Error(String(response.status));
        return response.json() as Promise<IconTable>;
      }),
    );
    fetched.get(url)?.catch(() => fetched.delete(url));
  }
  return fetched.get(url) as Promise<IconTable>;
}

/** The core icons' drawings: small, and enough to draw them at any size. */
export const coreDrawings = (): Promise<IconTable> => tableAt("/icons/core.json");
const allDrawings = (): Promise<IconTable> => tableAt("/icons/phosphor.json");

/** An icon's drawing at a size, as a mask: the bold cut at 16 and the regular cut above. */
function maskFor(table: IconTable, name: string, size: IconSize): string | undefined {
  const cuts = table[name];
  return cuts ? dataUrl(svgOf({ box: 256, paths: [...cuts[size === 16 ? 0 : 1]] })) : undefined;
}

/** Draws an element marked `data-draw` as an icon at a size. */
function drawOn(element: HTMLElement, table: IconTable, name: string, size: IconSize): void {
  const mask = maskFor(table, name, size);
  if (!mask) return;
  element.style.setProperty("--drawing", mask);
  element.dataset.draw = String(size);
}

const tiles = (): HTMLElement[] => [...document.querySelectorAll<HTMLElement>("[data-page-main] [data-icon]")];
const drawnOf = (tile: HTMLElement): HTMLElement | null => tile.querySelector<HTMLElement>("[data-draw]");

/** What a tile copies right now: its class and markup at the size it is drawn at, and the drawing on the screen. */
function copiesOf(tile: HTMLElement): string {
  const drawn = drawnOf(tile);
  const size = readSize(drawn?.dataset.draw);
  return JSON.stringify(iconCopies(tile.dataset.icon ?? "", size, drawn ? readMask(drawn.style.getPropertyValue("--drawing")) : undefined, tile.dataset.symbol));
}

/** Gives a tile what it copies, just before anything reads it: the key bar on focus, the copy on a press. */
function prime(event: Event): void {
  const tile = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-page-main] [data-icon]") : null;
  if (tile?.dataset.icon) tile.dataset.copy = copiesOf(tile);
}
// In the capture phase, so each runs before the listener it feeds.
document.addEventListener("focusin", prime, { capture: true });
document.addEventListener("click", prime, { capture: true });

/** Draws every tile on the page at a size, from whichever tables are to hand, and says so on the control. */
async function show(size: IconSize): Promise<void> {
  for (const button of document.querySelectorAll<HTMLElement>("[data-set-icon-size]")) button.setAttribute("aria-pressed", String(button.dataset.setIconSize === String(size)));
  const all = document.querySelector<HTMLElement>("[data-icons-all]");
  // The page draws its core icons at 16 itself. Anything else needs the table: the core's rows of it, or all of it.
  const needed = tiles().some((tile) => readSize(drawnOf(tile)?.dataset.draw) !== size);
  if (!needed) return;
  let core: IconTable;
  try {
    core = await coreDrawings();
  } catch {
    return;
  }
  const rest = all?.dataset.loaded === undefined ? undefined : await allDrawings().catch(() => undefined);
  // The choice may have changed while the table was on its way.
  if (chosenSize() !== size) return;
  for (const tile of tiles()) {
    const drawn = drawnOf(tile);
    const name = tile.dataset.icon;
    if (drawn && name) drawOn(drawn, rest?.[name] ? rest : core, name, size);
    // What it copied was read at the old size.
    if (document.activeElement === tile) tile.dataset.copy = copiesOf(tile);
  }
}

/** Draws the icons search found, each on the element that names it, once the core icons' drawings are in. */
export function drawFound(root: ParentNode): void {
  const waiting = [...root.querySelectorAll<HTMLElement>("[data-icon-drawing]")];
  if (!waiting.length) return;
  void coreDrawings()
    .then((table) => {
      for (const element of waiting) if (element.isConnected) drawOn(element, table, element.dataset.iconDrawing ?? "", 16);
    })
    .catch(() => undefined);
}

/** Fetches the rest of Phosphor and adds a tile for each icon the page doesn't already show. Once for each visit. */
async function showAll(): Promise<void> {
  const all = document.querySelector<HTMLElement>("[data-icons-all]");
  const blank = document.querySelector<HTMLTemplateElement>("[data-icon-tile]")?.content.querySelector<HTMLElement>("[data-icon]");
  if (!all || !blank || all.dataset.loaded !== undefined || all.dataset.loading !== undefined) return;
  const failed = document.querySelector<HTMLElement>("[data-icons-failed]");
  all.dataset.loading = "";
  all.setAttribute("aria-busy", "true");
  let table: IconTable;
  try {
    table = await allDrawings();
  } catch {
    delete all.dataset.loading;
    all.removeAttribute("aria-busy");
    if (failed) failed.hidden = false;
    return;
  }
  // The page was swapped while the table was on its way.
  if (!all.isConnected) return;
  const started = performance.now();
  const size = chosenSize();
  const shown = new Set(tiles().map((tile) => tile.dataset.icon));
  const built = document.createDocumentFragment();
  for (const name of Object.keys(table)) {
    if (shown.has(name)) continue;
    const tile = blank.cloneNode(true) as HTMLElement;
    tile.id = `icon-${name}`;
    tile.dataset.icon = name;
    tile.dataset.filter = name;
    tile.dataset.copy = JSON.stringify(iconCopies(name, size, undefined));
    // Only one tile of a group is a tab stop, and the keyboard layer picks which.
    tile.tabIndex = -1;
    const label = tile.querySelector<HTMLElement>("[data-icon-name]");
    if (label) label.textContent = name;
    const drawn = drawnOf(tile);
    if (drawn) drawOn(drawn, table, name, size);
    built.append(tile);
  }
  all.replaceChildren(built);
  delete all.dataset.loading;
  all.removeAttribute("aria-busy");
  all.dataset.loaded = "";
  all.hidden = false;
  if (failed) failed.hidden = true;
  const prompt = document.querySelector<HTMLElement>("[data-icons-prompt]");
  if (prompt) prompt.hidden = true;
  performance.measure("icons:tiles", { start: started, end: performance.now() });
  // The filter narrows the new tiles to what is typed, and the keyboard layer gives the new group its tab stop.
  const field = document.querySelector<HTMLInputElement>("[data-filter-input]");
  if (field?.value) field.dispatchEvent(new Event("input", { bubbles: true }));
  document.dispatchEvent(new CustomEvent("bruhs:filtered"));
  land();
}

/** Arriving at an icon's address puts focus on it, as for any token. One outside the core list is fetched first. */
function land(): void {
  if (!document.querySelector("[data-icons-all]")) return;
  let id = "";
  try {
    id = decodeURIComponent(location.hash.slice(1));
  } catch {
    return;
  }
  if (!id.startsWith("icon-")) return;
  const tile = document.getElementById(id);
  if (!tile) return void showAll();
  if (document.activeElement !== tile) {
    tile.scrollIntoView({ block: "center" });
    tile.focus({ preventScroll: true });
  }
}

document.addEventListener("click", (event) => {
  const target = event.target instanceof Element ? event.target : null;
  const size = target?.closest<HTMLElement>("[data-set-icon-size]");
  if (size) {
    const next = readSize(size.dataset.setIconSize);
    remember(storage(), ICON_SIZE_KEY, next === 16 ? null : String(next));
    void show(next);
    return;
  }
  if (target?.closest("[data-icons-load]")) void showAll();
});

// The first thing typed into the page's filter asks for the rest: someone looking for an icon wants all of them searched.
document.addEventListener("input", (event) => {
  if (event.target instanceof HTMLInputElement && event.target.matches("[data-filter-input]") && event.target.value.trim()) void showAll();
});

window.addEventListener("hashchange", land);

onPage(() => {
  if (!document.querySelector("[data-icons-all]")) return;
  void show(chosenSize());
  land();
});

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
import { type Drawing, type Drawn, ICON_SIZES, type IconSize, type IconTable, iconCopies, readMask } from "@/site/icons";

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

/**
 * The size the page is asked to draw at. It is kept here, and storage only remembers it for the next visit: a browser
 * that refuses to store anything still has a size control that works.
 */
let chosen: IconSize | undefined;
const chosenSize = (): IconSize => chosen ?? readSize(remembered(storage(), ICON_SIZE_KEY));

/** What an address serves, fetched once. A failure is forgotten, so the next try fetches again. */
const fetched = new Map<string, Promise<unknown>>();
function fileAt<T>(url: string): Promise<T> {
  if (!fetched.has(url)) {
    fetched.set(
      url,
      fetch(url).then((response) => {
        if (!response.ok) throw new Error(String(response.status));
        return response.json() as Promise<unknown>;
      }),
    );
    fetched.get(url)?.catch(() => fetched.delete(url));
  }
  return fetched.get(url) as Promise<T>;
}

/** The core icons as they are drawn at each size, Bruhs' own among them: small, and all the page needs for them. */
export const coreDrawings = (): Promise<Readonly<Record<string, Drawn>>> => fileAt("/icons/core.json");
/** Phosphor's table: every other icon's bold, regular and fill cuts. */
const allDrawings = (): Promise<IconTable> => fileAt("/icons/phosphor.json");

/** What the page has to draw from: the core icons as drawn, and Phosphor's table once it has been fetched. */
interface Sources {
  readonly core: Readonly<Record<string, Drawn>>;
  readonly rest?: IconTable;
}

/** An icon's drawing at a size: as the theme draws a core icon there, or Phosphor's bold cut at 16 and regular above. */
function drawingFor({ core, rest }: Sources, name: string, size: IconSize): Drawing | undefined {
  const drawn = core[name]?.[size];
  if (drawn) return drawn;
  const cuts = rest?.[name];
  return cuts ? { box: 256, paths: cuts[size === 16 ? 0 : 1] } : undefined;
}

/** Draws an element marked `data-draw` as an icon at a size. */
function drawOn(element: HTMLElement, sources: Sources, name: string, size: IconSize): void {
  const drawing = drawingFor(sources, name, size);
  if (!drawing) return;
  element.style.setProperty("--drawing", dataUrl(svgOf({ box: drawing.box, paths: [...drawing.paths] })));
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

/** Says on the control which size the page is drawn at. */
function press(size: IconSize): void {
  for (const button of document.querySelectorAll<HTMLElement>("[data-set-icon-size]")) button.setAttribute("aria-pressed", String(button.dataset.setIconSize === String(size)));
}

/** The size the tiles on the page are drawn at now. */
const drawnSize = (): IconSize => readSize(tiles().map((tile) => drawnOf(tile)?.dataset.draw)[0]);

/**
 * Draws every tile on the page at a size, from whichever tables are to hand, and says so on the control. False when
 * the drawings for it could not be fetched, and the tiles are as they were.
 */
async function show(size: IconSize): Promise<boolean> {
  press(size);
  const all = document.querySelector<HTMLElement>("[data-icons-all]");
  // The page draws its core icons at 16 itself. Anything else needs the table: the core's rows of it, or all of it.
  const needed = tiles().some((tile) => readSize(drawnOf(tile)?.dataset.draw) !== size);
  if (!needed) return true;
  let core: Readonly<Record<string, Drawn>>;
  try {
    core = await coreDrawings();
  } catch {
    return false;
  }
  const rest = all?.dataset.loaded === undefined ? undefined : await allDrawings().catch(() => undefined);
  // The choice may have changed while the table was on its way.
  if (chosenSize() !== size) return true;
  for (const tile of tiles()) {
    const drawn = drawnOf(tile);
    const name = tile.dataset.icon;
    if (drawn && name) drawOn(drawn, { core, rest }, name, size);
    // What it copied was read at the old size.
    if (document.activeElement === tile) tile.dataset.copy = copiesOf(tile);
  }
  return true;
}

/**
 * Takes a size as the page's: draws at it and, when asked, remembers it. A size whose drawings will not come is given
 * up: the control goes back to the size on the screen, which is said beside it, and nothing is remembered.
 */
async function choose(size: IconSize, keep: boolean): Promise<void> {
  const before = drawnSize();
  const failed = document.querySelector<HTMLElement>("[data-icon-size-failed]");
  chosen = size;
  const drawn = await show(size);
  // Another size was chosen while this one was on its way, and it has the say now.
  if (chosen !== size) return;
  if (failed) failed.hidden = drawn;
  if (!drawn) {
    chosen = before;
    press(before);
    return;
  }
  if (keep) remember(storage(), ICON_SIZE_KEY, size === 16 ? null : String(size));
}

/** Draws the icons search found, each on the element that names it, once the core icons' drawings are in. */
export function drawFound(root: ParentNode): void {
  const waiting = [...root.querySelectorAll<HTMLElement>("[data-icon-drawing]")];
  if (!waiting.length) return;
  void coreDrawings()
    .then((core) => {
      for (const element of waiting) if (element.isConnected) drawOn(element, { core }, element.dataset.iconDrawing ?? "", 16);
    })
    .catch(() => undefined);
}

/** Fetches the rest of Phosphor and adds a tile for each icon the page doesn't already show. Once for each visit. */
async function showAll(): Promise<void> {
  const all = document.querySelector<HTMLElement>("[data-icons-all]");
  const blank = document.querySelector<HTMLTemplateElement>("[data-icon-tile]")?.content.querySelector<HTMLElement>("[data-icon]");
  if (!all || !blank || all.dataset.loaded !== undefined || all.dataset.loading !== undefined) return;
  // The button that asks for them goes away once they are here. Focus on it would be dropped with it.
  const asked = document.activeElement instanceof HTMLElement && document.activeElement.matches("[data-icons-load]");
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
    if (drawn) drawOn(drawn, { core: {}, rest: table }, name, size);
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
  if (asked) {
    // Whoever pressed the button is put on the first of what it brought, and told how many came.
    const first = all.querySelector<HTMLElement>("[data-icon]");
    if (first && !location.hash.startsWith("#icon-")) first.focus();
    const status = document.getElementById("copy-status");
    if (status) status.textContent = `Showing ${all.childElementCount.toLocaleString("en-US")} more icons`;
  }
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
    void choose(readSize(size.dataset.setIconSize), true);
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
  // Each arrival starts from what is remembered. It is already remembered, so it is not stored again.
  chosen = undefined;
  void choose(chosenSize(), false);
  land();
});

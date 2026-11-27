/**
 * Search. The index is one file, fetched the first time someone reaches for search and then kept. Matching runs
 * here, on every key. Enter copies a token, a class or an icon in the chosen format, and opens a page or a section;
 * Command Enter opens the page a token, a class or an icon is on. Nothing typed is ever turned into markup.
 *
 * The dialog is the theme's command palette, and the theme's script does what it does for any palette: it opens this
 * one on Command K, moves the mark with Down and Up, names the marked row to the field, and presses that row on
 * Enter. What is here is the search's own: its index, its rows, what a row says, and what a press on one does.
 */
import { navigate } from "astro:transitions/client";
import { chosenFormat } from "@/scripts/copy";
import { drawFound } from "@/scripts/icons";
import { onPage } from "@/scripts/page";
import { copyMessage, FORMAT_LABELS, pick } from "@/site/formats";
import { search, type SearchGroup, type SearchRecord } from "@/site/search-index";

const TITLES: Readonly<Record<SearchRecord["k"], string>> = { token: "Tokens", class: "Classes", icon: "Icons", section: "Sections", page: "Pages" };
// A row is the theme's, with its name set as code. It takes its height from the theme and from what it holds, which
// under a finger is a 44px link to the row's page, so it pads nothing above or below.
const row = "menu-item py-0 text-code";

let index: Promise<SearchRecord[]> | undefined;
let records: SearchRecord[] | undefined;
let shown: SearchRecord[] = [];

/** The index, fetched once. A failure is forgotten, so the next try fetches again. */
function load(): Promise<SearchRecord[]> {
  index ??= fetch("/search.json")
    .then((response) => {
      if (!response.ok) throw new Error(String(response.status));
      return response.json() as Promise<SearchRecord[]>;
    })
    .then((loaded) => {
      records = loaded;
      return loaded;
    });
  index.catch(() => {
    index = undefined;
  });
  return index;
}

const part = <Kind extends HTMLElement = HTMLElement>(name: string): Kind | null => document.querySelector<Kind>(`[data-search-${name}]`);
// Search is not one page's: it copies in the chosen format wherever it is opened, and a record without it copies as a class.
const copies = (record: SearchRecord): string | null => (record.c ? pick(record.c, chosenFormat()).text : null);

function mark(name: string): Node {
  const found = part<HTMLTemplateElement>("marks")?.content.querySelector(`[data-mark="${name}"]`);
  return found ? found.cloneNode(true) : document.createTextNode("");
}

/** A name with the letters that matched in the accent: text nodes and spans, never markup from what was typed. */
function highlighted(name: string, query: string): DocumentFragment {
  const lowered = name.toLowerCase();
  const hit = new Array<boolean>(name.length).fill(false);
  for (const term of query.toLowerCase().split(/\s+/).filter(Boolean)) {
    const at = lowered.indexOf(term);
    if (at >= 0) hit.fill(true, at, at + term.length);
  }
  const out = document.createDocumentFragment();
  for (let i = 0; i < name.length; ) {
    let end = i;
    while (end < name.length && hit[end] === hit[i]) end += 1;
    const text = name.slice(i, end);
    if (hit[i]) {
      const span = document.createElement("span");
      span.className = "text-accent";
      span.textContent = text;
      out.append(span);
    } else out.append(text);
    i = end;
  }
  return out;
}

function status(message: string, retry = false): void {
  const slot = part("status");
  if (!slot) return;
  slot.replaceChildren(message);
  if (!retry) return;
  const again = document.createElement("button");
  again.type = "button";
  again.className = "btn btn-outline btn-sm";
  again.dataset.searchRetry = "";
  again.textContent = "Try again";
  slot.append(again);
}

/** The row the theme's script has marked, and the record a row stands for. */
const marked = (): HTMLElement | null => part("results")?.querySelector<HTMLElement>('[role="option"][aria-selected="true"]') ?? null;
const recordOf = (option: Element | null): SearchRecord | undefined => (option instanceof HTMLElement ? shown[Number(option.dataset.at)] : undefined);

/**
 * Says, on the rows and in the line of keys, what Enter does. Every row says where it leads. The marked one says what
 * Enter does instead: for a token, the text it copies, which stands in for its page; for a page or a section, "Open"
 * beside the page it is on. The theme's script moves the mark, and this follows it.
 */
function say(): void {
  const chosen = marked();
  for (const option of part("results")?.querySelectorAll<HTMLElement>('[role="option"]') ?? []) {
    const record = recordOf(option);
    const side = option.querySelector<HTMLElement>("[data-side]");
    if (!record || !side) continue;
    if (option !== chosen) side.textContent = record.h;
    else if (record.c) side.textContent = `Copy ${copies(record)}`;
    else {
      const does = document.createElement("span");
      does.className = "ml-3 text-fg";
      does.textContent = "Open";
      side.replaceChildren(record.h, does);
    }
  }
  const record = recordOf(chosen);
  const enter = part("enter");
  if (enter) enter.textContent = record?.c ? "Copy" : "Open";
  const hint = part("open-hint");
  if (hint) hint.hidden = !record?.c;
}

function render(groups: SearchGroup[], query: string): void {
  const list = part("results");
  if (!list) return;
  shown = groups.flatMap((group) => group.results);
  const built: Node[] = [];
  let at = 0;
  for (const group of groups) {
    const heading = document.createElement("p");
    heading.className = "palette-heading";
    heading.setAttribute("role", "presentation");
    const count = document.createElement("span");
    count.className = "tabular-nums";
    // A group holds its best few. When more matched, the count says so.
    count.textContent = group.total > group.results.length ? `${group.results.length} of ${group.total}` : String(group.total);
    heading.append(TITLES[group.kind], count);
    built.push(heading);
    for (const record of group.results) {
      const option = document.createElement("div");
      option.id = `search-option-${at}`;
      option.className = row;
      option.setAttribute("role", "option");
      // The first row is the marked one. The theme's script moves the mark from there.
      option.setAttribute("aria-selected", String(at === 0));
      option.dataset.at = String(at);
      // A row that copies says "Copied" for a moment before the search closes itself, so a press leaves it open.
      if (record.c) option.setAttribute("data-keep-open", "");
      const lead = document.createElement("span");
      lead.className = "flex w-5 shrink-0 justify-center";
      if (record.w) {
        const swatch = document.createElement("span");
        swatch.className = "block size-4 rounded-seed inset-ring inset-ring-hairline forced-color-adjust-none";
        swatch.style.background = record.w;
        lead.append(swatch);
      } else lead.append(mark(record.k === "token" ? "class" : record.k));
      // An icon's row starts with the icon itself, drawn once its drawing is in.
      const picture = record.k === "icon" ? lead.querySelector<HTMLElement>("[data-draw]") : null;
      if (picture) picture.dataset.iconDrawing = record.n;
      const name = document.createElement("span");
      name.className = "min-w-0 truncate";
      name.append(highlighted(record.n, query));
      const side = document.createElement("span");
      side.className = "ml-auto shrink-0 truncate pl-3 text-label-sm text-fg-secondary";
      side.dataset.side = "";
      option.append(lead, name, side);
      if (record.c) {
        // A token or a class copies on a press. This goes to its page: the only way there by touch.
        const open = document.createElement("a");
        open.href = record.u;
        open.className = "grid size-11 shrink-0 place-items-center rounded-grape pointer-fine:hidden";
        open.setAttribute("aria-label", `Open ${record.n} on ${record.h}`);
        open.dataset.searchGo = "";
        open.append(mark("open"));
        option.append(open);
      }
      built.push(option);
      at += 1;
    }
  }
  list.replaceChildren(...built);
  drawFound(list);
  // The field says whether it has a list open and which row is the chosen one. With no rows it names neither.
  const field = part("input");
  field?.setAttribute("aria-expanded", String(shown.length > 0));
  if (shown.length) field?.setAttribute("aria-activedescendant", "search-option-0");
  else field?.removeAttribute("aria-activedescendant");
  say();
}

function update(): void {
  const field = part<HTMLInputElement>("input");
  const query = field?.value ?? "";
  const format = part("format");
  if (format) format.textContent = FORMAT_LABELS[chosenFormat()];
  if (!query.trim()) {
    render([], "");
    return status("Type a name: a page, a color, a class.");
  }
  if (!records) {
    render([], "");
    status("Loading");
    load().then(update, () => status("Search could not load. Check your connection and try again.", true));
    return;
  }
  const groups = search(records, query);
  render(groups, query);
  status(groups.length ? "" : `Nothing matches ${query.trim().slice(0, 60)}.`);
}

function close(): void {
  part<HTMLDialogElement>("dialog")?.close();
}

function open(): void {
  const dialog = part<HTMLDialogElement>("dialog");
  if (dialog && !dialog.open) dialog.showModal();
}

/** What the search does each time it opens, whether a button of the site's opened it or the theme's script did. */
function opened(): void {
  void load().catch(() => undefined);
  const field = part<HTMLInputElement>("input");
  if (field) field.value = "";
  // Emptied, so that copying the same thing again is said again.
  const said = part("said");
  if (said) said.textContent = "";
  update();
}

const watched = new WeakSet<Element>();
/** Follows the dialog of the page that is here now: each page the router brings has its own. */
function watch(): void {
  const dialog = part<HTMLDialogElement>("dialog");
  if (!dialog || watched.has(dialog)) return;
  watched.add(dialog);
  new MutationObserver(() => {
    if (dialog.open) opened();
  }).observe(dialog, { attributes: true, attributeFilter: ["open"] });
}

async function act(record: SearchRecord, go: boolean): Promise<void> {
  const text = go ? null : copies(record);
  if (text === null) {
    close();
    await navigate(record.u);
    return;
  }
  let ok = true;
  try {
    if (!navigator.clipboard) throw new Error("no clipboard");
    await navigator.clipboard.writeText(text);
  } catch {
    ok = false;
  }
  // Said inside the dialog: while it is open, the page behind it is inert and a status out there is not read.
  const said = part("said");
  if (said) said.textContent = ok ? copyMessage("copied", text) : "";
  const side = part("results")?.querySelector<HTMLElement>(`[data-at="${shown.indexOf(record)}"] [data-side]`);
  if (!ok) {
    // The value itself goes in the row, to be selected and copied by hand, and the list says why.
    if (side) {
      side.textContent = text;
      side.classList.add("select-all", "text-fg");
    }
    status(copyMessage("failed", text));
    return;
  }
  if (side) side.replaceChildren(mark("copied"), ` Copied ${text}`);
  setTimeout(close, 650);
}

document.addEventListener("bruhs:open-search", open);

document.addEventListener("click", (event) => {
  const target = event.target instanceof Element ? event.target : null;
  if (!target) return;
  if (target.closest("[data-open-search]")) return open();
  if (target.closest("[data-search-retry]")) return update();
  const dialog = part<HTMLDialogElement>("dialog");
  // A press on the backdrop lands on the dialog itself.
  if (target === dialog) return close();
  if (target.closest("[data-search-go]")) return close();
  const option = target.closest<HTMLElement>('[data-search-results] [role="option"]');
  const record = option ? shown[Number(option.dataset.at)] : undefined;
  if (record) void act(record, (event as MouseEvent).metaKey || (event as MouseEvent).ctrlKey);
});

document.addEventListener("input", (event) => {
  if (event.target instanceof Element && event.target.matches("[data-search-input]")) update();
});

// The theme's script moves the mark and says so on the list.
document.addEventListener("bruhs:select", (event) => {
  if (event.target instanceof Element && event.target.matches("[data-search-results]")) say();
});

// Down, Up and Enter are the theme's script's. With Command or Control, Enter opens the page a token is on.
document.addEventListener("keydown", (event) => {
  if (!(event.target instanceof Element) || !event.target.matches("[data-search-input]")) return;
  const record = event.key === "Enter" && (event.metaKey || event.ctrlKey) ? recordOf(marked()) : undefined;
  if (!record) return;
  void act(record, true);
  event.preventDefault();
});

// Reaching for search fetches the index, so it is there by the first key.
for (const reach of ["pointerenter", "focusin", "touchstart"] as const) {
  document.addEventListener(
    reach,
    (event) => {
      if (event.target instanceof Element && event.target.closest("[data-open-search]")) void load().catch(() => undefined);
    },
    { capture: true, passive: true },
  );
}

/** Arriving at a token's address puts focus on it, so the next Enter copies it. */
function land(): void {
  let id = "";
  try {
    id = decodeURIComponent(location.hash.slice(1));
  } catch {
    return;
  }
  const item = id ? document.getElementById(id) : null;
  if (item?.matches("[data-copy]")) item.focus({ preventScroll: true });
}

onPage(() => {
  close();
  watch();
  land();
});
window.addEventListener("hashchange", land);

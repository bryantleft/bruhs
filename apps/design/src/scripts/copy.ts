/**
 * Copying, for the whole site, from one listener on `document`, so it survives the router swapping the page.
 *
 * `data-copy` holds what a token copies as in each format, as JSON, and the click copies it in the chosen format.
 * `data-copy-text` holds text to copy as it is, and `data-copy-url` the address of a text too long to carry in the
 * page. `data-set-format` chooses the format, which the browser keeps. A copy the browser refuses is said in the
 * shell's `data-copy-failed` note, with the value to select.
 */
import { onPage } from "@/scripts/page";
import { FORMAT_KEY, remember, remembered } from "@/site/appearance";
import { type Copies, copyMessage, type FormatId, FORMATS, pick, readFormat } from "@/site/formats";

const COPIED_MS = 1500;

function storage(): Storage | undefined {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

/** The formats this page offers, from its toolbar. A page with no toolbar copies as a class. */
export function offeredFormats(): readonly FormatId[] {
  const listed = document.querySelector<HTMLElement>("[data-toolbar]")?.dataset.formats?.split(" ").filter((format): format is FormatId => FORMATS.includes(format as FormatId));
  return listed?.length ? listed : ["class"];
}

/** The format the person chose, whatever this page offers. Search copies in it from any page. */
export function chosenFormat(): FormatId {
  return readFormat(remembered(storage(), FORMAT_KEY));
}

/** The chosen format, or Class on a page that doesn't offer it. The choice itself is left alone. */
export function currentFormat(): FormatId {
  const chosen = chosenFormat();
  return offeredFormats().includes(chosen) ? chosen : "class";
}

function announce(message: string): void {
  const status = document.getElementById("copy-status");
  if (!status) return;
  // Cleared first, so the same message twice in a row is still read.
  status.textContent = "";
  requestAnimationFrame(() => {
    status.textContent = message;
  });
}

/**
 * Says a copy failed, where it can be seen, and gives the way on: the value to select, or for a text too long to
 * show, the address to open and copy from. It is an alert, so a screen reader hears it too.
 */
function failed(text: string, url?: string): void {
  const note = document.querySelector<HTMLElement>("[data-copy-failed]");
  if (!note) return announce(copyMessage("failed", text));
  const value = note.querySelector<HTMLElement>("[data-copy-value]");
  const link = note.querySelector<HTMLAnchorElement>("[data-copy-open]");
  if (value) {
    value.textContent = url ? "" : text;
    value.hidden = Boolean(url);
  }
  if (link) {
    link.hidden = !url;
    if (url) link.href = url;
  }
  const words = note.querySelector<HTMLElement>("[data-copy-words]");
  if (words) words.textContent = url ? "Copy failed. Open the text and copy it there." : copyMessage("failed", text);
  note.hidden = false;
}

function succeeded(target: HTMLElement, text: string): void {
  const note = document.querySelector<HTMLElement>("[data-copy-failed]");
  if (note) note.hidden = true;
  announce(copyMessage("copied", text));
  target.dataset.copied = "";
  setTimeout(() => delete target.dataset.copied, COPIED_MS);
}

function syncFormat(): void {
  const format = currentFormat();
  for (const button of document.querySelectorAll<HTMLElement>("[data-set-format]")) button.setAttribute("aria-pressed", String(button.dataset.setFormat === format));
  document.dispatchEvent(new CustomEvent("bruhs:format", { detail: { format } }));
}

export function setFormat(format: FormatId): void {
  remember(storage(), FORMAT_KEY, format);
  syncFormat();
}

/** What an element would copy right now, or null if it copies nothing. */
export function copyOf(element: HTMLElement): string | null {
  if (element.dataset.copyText !== undefined) return element.dataset.copyText;
  const held = element.dataset.copy;
  if (held === undefined) return null;
  if (!held.startsWith("{")) return held;
  try {
    return pick(JSON.parse(held) as Copies, currentFormat()).text;
  } catch {
    return null;
  }
}

/** Text at an address, fetched once: a page's plain text is too long to carry in the page. */
const fetched = new Map<string, Promise<string>>();
function textAt(url: string): Promise<string> {
  if (!fetched.has(url)) {
    fetched.set(
      url,
      fetch(url).then((response) => {
        if (!response.ok) throw new Error(String(response.status));
        return response.text();
      }),
    );
    // A failed fetch is forgotten, so the next press tries again.
    fetched.get(url)?.catch(() => fetched.delete(url));
  }
  return fetched.get(url) as Promise<string>;
}

/**
 * Copies the text at an address. The write is made inside the press, with the text still on its way: Safari refuses
 * a write that waited for anything, and a clipboard item may hold a promise. A browser without clipboard items
 * waits for the text and then writes it, which works wherever a late write is allowed.
 */
async function copyFrom(target: HTMLElement, url: string): Promise<void> {
  const text = textAt(url);
  try {
    if (!navigator.clipboard) throw new Error("no clipboard");
    if (typeof ClipboardItem === "function" && navigator.clipboard.write) {
      await navigator.clipboard.write([new ClipboardItem({ "text/plain": text.then((body) => new Blob([body], { type: "text/plain" })) })]);
    } else await navigator.clipboard.writeText(await text);
    succeeded(target, await text);
  } catch {
    failed("", url);
  }
}

async function copy(target: HTMLElement): Promise<void> {
  const text = copyOf(target);
  if (text === null) {
    if (target.dataset.copyUrl) await copyFrom(target, target.dataset.copyUrl);
    return;
  }
  let ok = true;
  try {
    // Missing on a page served without HTTPS, and refused when the browser says so.
    if (!navigator.clipboard) throw new Error("no clipboard");
    await navigator.clipboard.writeText(text);
  } catch {
    ok = false;
  }
  // Search shows its own failure in its own list, beside the row.
  if (ok) succeeded(target, text);
  else failed(text);
  target.dispatchEvent(new CustomEvent("bruhs:copied", { bubbles: true, detail: { text, ok } }));
}

document.addEventListener("click", (event) => {
  const target = event.target instanceof Element ? event.target : null;
  const note = target?.closest("[data-copy-dismiss]")?.closest<HTMLElement>("[data-copy-failed]");
  if (note) {
    note.hidden = true;
    return;
  }
  const format = target?.closest<HTMLElement>("[data-set-format]");
  if (format) return setFormat(readFormat(format.dataset.setFormat));
  const copyable = target?.closest<HTMLElement>("[data-copy], [data-copy-text], [data-copy-url]");
  if (copyable) void copy(copyable);
});

// Reaching for a button that copies from an address fetches it early, so the copy itself happens inside the press,
// where every browser allows it.
for (const reach of ["pointerenter", "focusin", "touchstart"] as const) {
  document.addEventListener(
    reach,
    (event) => {
      const url = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-copy-url]")?.dataset.copyUrl : undefined;
      if (url) void textAt(url).catch(() => undefined);
    },
    { capture: true, passive: true },
  );
}

onPage(syncFormat);

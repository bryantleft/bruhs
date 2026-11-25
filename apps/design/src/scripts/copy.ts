/**
 * Copying, for the whole site, from one listener on `document`, so it survives the router swapping the page.
 *
 * `data-copy` holds what a token copies as in each format, as JSON, and the click copies it in the chosen format.
 * `data-copy-text` holds text to copy as it is. `data-set-format` chooses the format, which the browser keeps.
 */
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

async function copy(target: HTMLElement): Promise<void> {
  let text = copyOf(target);
  if (text === null && target.dataset.copyUrl) {
    try {
      text = await textAt(target.dataset.copyUrl);
    } catch {
      announce(copyMessage("failed", ""));
      return;
    }
  }
  if (text === null) return;
  let ok = true;
  try {
    // Missing on a page served without HTTPS, and refused when the browser says so.
    if (!navigator.clipboard) throw new Error("no clipboard");
    await navigator.clipboard.writeText(text);
  } catch {
    ok = false;
  }
  announce(copyMessage(ok ? "copied" : "failed", text));
  if (ok) {
    target.dataset.copied = "";
    setTimeout(() => delete target.dataset.copied, COPIED_MS);
  }
  target.dispatchEvent(new CustomEvent("bruhs:copied", { bubbles: true, detail: { text, ok } }));
}

document.addEventListener("click", (event) => {
  const target = event.target instanceof Element ? event.target : null;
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

document.addEventListener("astro:page-load", syncFormat);

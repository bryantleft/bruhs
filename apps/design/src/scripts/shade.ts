/**
 * Opens a shade under its band when it is copied: every format it copies as, how it reads as text, and the roles
 * that use it. One shade is open at a time, and a second press closes it. The panel is a copy of the page's
 * template, filled from the shade.
 */
import type { Copies, FormatId } from "@/site/formats";
import { currentFormat } from "@/scripts/copy";

interface ShadeFacts {
  readonly onDark: number;
  readonly onLight: number;
  readonly usedBy: readonly string[];
}

const grade = (ratio: number): [label: string, key: string] => (ratio >= 7 ? ["AAA", "aa"] : ratio >= 4.5 ? ["AA", "aa"] : ratio >= 3 ? ["Large", "large"] : ["Low", "low"]);

function close(): HTMLElement | null {
  const open = document.querySelector<HTMLElement>('[data-shade][aria-expanded="true"]');
  if (!open) return null;
  open.setAttribute("aria-expanded", "false");
  const panel = open.closest("[data-band]")?.querySelector<HTMLElement>("[data-shade-panel]");
  if (panel) {
    panel.hidden = true;
    panel.replaceChildren();
  }
  return open;
}

function open(shade: HTMLElement, copied: boolean): void {
  const template = document.querySelector<HTMLTemplateElement>("[data-shade-template]");
  const panel = shade.closest("[data-band]")?.querySelector<HTMLElement>("[data-shade-panel]");
  if (!template || !panel) return;
  let copies: Copies;
  let facts: ShadeFacts;
  try {
    copies = JSON.parse(shade.dataset.copy ?? "");
    facts = JSON.parse(shade.dataset.shade ?? "");
  } catch {
    return;
  }
  close();
  const content = template.content.cloneNode(true) as DocumentFragment;
  const slot = (name: string): HTMLElement | null => content.querySelector<HTMLElement>(`[data-slot="${name}"]`);
  slot("group")?.setAttribute("aria-label", shade.id);
  const chosen = currentFormat();
  for (const row of content.querySelectorAll<HTMLElement>("[data-format]")) {
    const text = copies[row.dataset.format as FormatId];
    if (text === undefined) {
      row.remove();
      continue;
    }
    const value = row.querySelector<HTMLElement>('[data-slot="value"]');
    const button = row.querySelector<HTMLElement>('[data-slot="copy"]');
    if (value) value.textContent = text;
    if (button) {
      button.dataset.copyText = text;
      button.setAttribute("aria-label", `Copy ${text}`);
      // The shade was just copied in the chosen format: its row says so for a moment.
      if (copied && row.dataset.format === chosen) {
        button.dataset.copied = "";
        setTimeout(() => delete button.dataset.copied, 1500);
      }
    }
  }
  for (const sample of content.querySelectorAll<HTMLElement>('[data-slot="sample"]')) sample.style.color = `var(--color-${shade.id})`;
  for (const [theme, ratio] of [["dark", facts.onDark], ["light", facts.onLight]] as const) {
    const [label, key] = grade(ratio);
    const number = slot(`ratio-${theme}`);
    const mark = slot(`grade-${theme}`);
    if (number) number.textContent = ratio.toFixed(1);
    if (mark) {
      mark.textContent = label;
      mark.dataset.grade = key;
    }
  }
  const used = slot("used");
  if (used) {
    if (!facts.usedBy.length) used.textContent = "No role uses this shade.";
    // Each name on one line of its own choosing: a role's name never breaks at its hyphen.
    facts.usedBy.forEach((name, index) => {
      const part = document.createElement("span");
      part.className = "whitespace-nowrap";
      part.textContent = name;
      used.append(...(index ? [", ", part] : [part]));
    });
  }
  panel.replaceChildren(content);
  panel.hidden = false;
  shade.setAttribute("aria-expanded", "true");
}

document.addEventListener("bruhs:copied", (event) => {
  const shade = event.target instanceof HTMLElement && event.target.matches("[data-shade]") ? event.target : null;
  if (!shade) return;
  // A press on the open shade puts it away. Escape does too, but only a keyboard has one.
  if (shade.getAttribute("aria-expanded") === "true") close();
  else open(shade, (event as CustomEvent<{ ok: boolean }>).detail.ok);
});

document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  const inBand = event.target instanceof Element ? event.target.closest("[data-band]") : null;
  if (!inBand?.querySelector('[data-shade][aria-expanded="true"]')) return;
  close()?.focus();
  event.stopPropagation();
});

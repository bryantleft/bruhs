/**
 * A demo's code is read back from the demo. Whatever changes inside one, whether a control of the page's, a press,
 * or what the theme's script writes, the code under it is printed again from what is there, and the button beside it
 * copies that. So the code always says what is on the screen. With script off the code is what the build printed.
 */
import { onPage } from "@/scripts/page";
import { colorHtml } from "@/site/color-html";
import { readHtml } from "@/site/read-html";

const watched = new WeakSet<Element>();

function watch(preview: HTMLElement): void {
  const demo = preview.closest("[data-demo]");
  const box = demo?.querySelector<HTMLElement>("[data-demo-code]");
  // One that the page keeps moving keeps the code it was written with.
  if (!demo || !box || watched.has(preview) || preview.hasAttribute("data-demo-still")) return;
  watched.add(preview);
  let printed = readHtml(preview);
  new MutationObserver(() => {
    const code = readHtml(preview);
    if (code === printed) return;
    printed = code;
    // The function escapes every sign that could be read as markup, so what it returns holds only its own spans.
    box.innerHTML = colorHtml(code);
    const copy = demo.querySelector<HTMLElement>("[data-demo-copy]");
    if (copy) copy.dataset.copyText = code;
    const lines = demo.querySelector("[data-demo-lines]");
    if (lines) lines.textContent = String(code.split("\n").length);
  }).observe(preview, { subtree: true, childList: true, attributes: true, characterData: true });
}

/* ---------------------------------------------------------------- controls */

const previewOf = (control: Element): HTMLElement | null => control.closest("[data-demo]")?.querySelector<HTMLElement>("[data-demo-preview]") ?? null;
/** What a control names in its demo. */
const named = (control: HTMLElement): Element[] => [...(previewOf(control)?.querySelectorAll(control.dataset.on ?? "*") ?? [])];
const press = (group: Element, chosen: (item: HTMLElement) => boolean): void => {
  for (const item of group.querySelectorAll<HTMLElement>(".segmented-item")) item.setAttribute("aria-pressed", String(chosen(item)));
};
/** A class on or off, leaving no empty attribute behind, which the code would print as a bare word. */
function setClass(thing: Element, name: string, on: boolean): void {
  thing.classList.toggle(name, on);
  if (!thing.classList.length) thing.removeAttribute("class");
}

const has = (thing: Element, control: HTMLElement): boolean => (control.dataset.class ? thing.classList.contains(control.dataset.class) : thing.hasAttribute(control.dataset.attribute ?? ""));
/**
 * What each thing a switch names carried when the switch was first flipped. A switch that began off, because not
 * every thing carried it, puts each back as it was written when it goes off again: the one box written disabled is
 * still disabled. A switch that began on takes it from all of them.
 */
const written = new WeakMap<HTMLElement, Map<Element, boolean>>();

function flip(control: HTMLInputElement): void {
  const things = named(control);
  let before = written.get(control);
  if (!before) {
    before = new Map(things.map((thing) => [thing, has(thing, control)]));
    written.set(control, before);
  }
  const beganOn = [...before.values()].every(Boolean);
  for (const thing of things) {
    const on = control.checked || (!beganOn && (before.get(thing) ?? false));
    if (control.dataset.class) setClass(thing, control.dataset.class, on);
    else if (on) thing.setAttribute(control.dataset.attribute ?? "", control.dataset.value ?? "");
    else thing.removeAttribute(control.dataset.attribute ?? "");
  }
}

function pick(item: HTMLElement): void {
  const group = item.closest<HTMLElement>("[data-demo-pick]");
  if (!group) return;
  const all: string[] = JSON.parse(group.dataset.classes ?? "[]");
  const chosen = item.dataset.value ?? "";
  for (const thing of named(group)) for (const name of all) if (name) setClass(thing, name, name === chosen);
  press(group, (other) => other === item);
}

/* ---------------------------------------------------------------- the appearance a demo is drawn in */

const root = document.documentElement;
/** Dark or light, as the page is drawn now. */
const pageTheme = (): string => (root.dataset.theme === "light" || (root.dataset.theme === "system" && matchMedia("(prefers-color-scheme: light)").matches) ? "light" : "dark");
const pageMore = (): boolean => (root.dataset.contrast ? root.dataset.contrast === "more" : matchMedia("(prefers-contrast: more)").matches);

/** Says on a demo's strip how it is drawn: its own appearance if it was given one, or the page's. */
function say(demo: Element): void {
  const preview = demo.querySelector<HTMLElement>("[data-demo-preview]");
  const theme = demo.querySelector("[data-demo-theme]");
  if (!preview || !theme) return;
  press(theme, (item) => item.dataset.value === (preview.dataset.theme ?? pageTheme()));
  demo.querySelector("[data-demo-contrast]")?.setAttribute("aria-pressed", String(preview.dataset.contrast ? preview.dataset.contrast === "more" : pageMore()));
}

/** Runs what enters again, and leaves the markup as it was. */
function play(button: HTMLElement): void {
  for (const thing of previewOf(button)?.querySelectorAll<HTMLElement>(button.dataset.demoPlay ?? "*") ?? []) {
    thing.style.animation = "none";
    // Reading a size makes the browser take the line above in before the next one undoes it.
    void thing.offsetWidth;
    thing.style.animation = "";
    if (!thing.getAttribute("style")) thing.removeAttribute("style");
  }
}

document.addEventListener("click", (event) => {
  const target = event.target instanceof Element ? event.target : null;
  const demo = target?.closest("[data-demo]");
  const preview = demo?.querySelector<HTMLElement>("[data-demo-preview]");
  if (!target || !demo || !preview) return;
  const item = target.closest<HTMLElement>("[data-demo-pick] .segmented-item");
  if (item) return pick(item);
  const theme = target.closest<HTMLElement>("[data-demo-theme] .segmented-item");
  const contrast = target.closest("[data-demo-contrast]");
  const again = target.closest<HTMLElement>("[data-demo-play]");
  if (again) return play(again);
  if (!theme && !contrast) return;
  // A demo with an appearance of its own is an island: it names its theme, and its contrast beside it.
  if (theme) preview.dataset.theme = theme.dataset.value;
  else {
    const more = contrast?.getAttribute("aria-pressed") !== "true";
    preview.dataset.theme ??= pageTheme();
    preview.dataset.contrast = more ? "more" : "standard";
  }
  say(demo);
});

document.addEventListener("change", (event) => {
  if (event.target instanceof HTMLInputElement && event.target.matches("[data-demo-switch]")) flip(event.target);
});

// A demo that has no appearance of its own follows the page's, and its strip says so.
document.addEventListener("bruhs:theme", () => {
  for (const demo of document.querySelectorAll("[data-demo]")) say(demo);
});

onPage(() => {
  for (const preview of document.querySelectorAll<HTMLElement>("[data-demo-preview]")) watch(preview);
  for (const demo of document.querySelectorAll("[data-demo]")) {
    // Each control shows what the demo is set to as it was written.
    for (const group of demo.querySelectorAll<HTMLElement>("[data-demo-pick]")) {
      const first = named(group)[0];
      const all: string[] = JSON.parse(group.dataset.classes ?? "[]");
      const set = all.find((name) => name && first?.classList.contains(name)) ?? "";
      press(group, (item) => (item.dataset.value ?? "") === set);
    }
    for (const control of demo.querySelectorAll<HTMLInputElement>("[data-demo-switch]")) {
      const things = named(control);
      control.checked = things.length > 0 && things.every((thing) => has(thing, control));
    }
    say(demo);
  }
});

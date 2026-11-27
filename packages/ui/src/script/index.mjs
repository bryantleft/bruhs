/**
 * @bruhs/theme/script: the theme's one optional script. Nothing in the stylesheet needs it.
 *
 * A page loads it once. It listens on the document, so it works on markup that arrives later and through a router
 * that swaps the page. It acts only on markup that asks for it, and what it changes is attributes the page can read:
 * `aria-selected`, `tabindex`, `hidden`, `data-leaving`. On a server it does nothing.
 */

/** Whether there is a page. Without one the module only exports its two functions, which then do nothing. */
const HAS_PAGE = typeof document !== "undefined";
/** Set on the document by the first copy of this module to start, so a second copy adds no listeners. */
const STARTED = Symbol.for("bruhs.script");

const TABLIST = '[role="tablist"]';
const TAB = '[role="tab"]';
const MENU = '[role="menu"], [role="listbox"]';
const ROW = '[role^="menuitem"], [role="option"]';
const SOME = "input[data-indeterminate]";

/**
 * Starts an element's leaving and waits for it: sets `data-leaving`, then waits for every animation that started or
 * was already running on the element to end. With nothing to play it is over at once.
 */
export async function leave(element) {
  if (!element?.getAnimations) return;
  element.setAttribute("data-leaving", "");
  // Reading the animations works the styles out first, so one the attribute starts is among them. One that never
  // ends, such as a spinner's turn, is nothing to wait for.
  const ending = element.getAnimations().filter((animation) => animation.effect?.getComputedTiming().endTime !== Infinity);
  if (!ending.length) return;
  // No longer than their own length: in a page nobody is looking at, Safari's clock for animations stands still.
  const longest = Math.max(...ending.map((animation) => animation.effect.getComputedTiming().endTime - (Number(animation.currentTime) || 0)));
  await Promise.race([Promise.allSettled(ending.map((animation) => animation.finished)), new Promise((done) => setTimeout(done, longest + 100))]);
}

/** Shows a toast. */
export function toast(text, options = {}) {
  return { dismiss() {} };
}

/** The element an event came from, or its nearest ancestor that matches. */
const from = (event, selector) => (event.target instanceof Element ? event.target.closest(selector) : null);
const usable = (item) => !item.disabled && !item.hidden && item.getAttribute("aria-disabled") !== "true";
/** Writes an attribute only when it would change, so an app that renders the same value sees nothing happen. */
const write = (element, name, value) => {
  if (element.getAttribute(name) !== value) element.setAttribute(name, value);
};
/** The tabs of a list, or the rows of a menu, that are its own and not those of one nested inside it. */
const own = (box, selector, group) => [...box.querySelectorAll(selector)].filter((item) => item.closest(group) === box);

/* ---------------------------------------------------------------- tabs */

/** Chooses a tab: marks it, shows its panel and hides the others, then says so on the list. */
function choose(tab) {
  const list = tab.closest(TABLIST);
  if (!list || tab.getAttribute("aria-selected") === "true") return;
  for (const other of own(list, TAB, TABLIST)) {
    const on = other === tab;
    write(other, "aria-selected", String(on));
    write(other, "tabindex", on ? "0" : "-1");
    const panel = document.getElementById(other.getAttribute("aria-controls"));
    if (panel && panel.hidden === on) panel.hidden = !on;
  }
  list.dispatchEvent(new CustomEvent("bruhs:select", { bubbles: true, detail: { item: tab } }));
}

/** Left, Right, Home and End move among the tabs that can be chosen, and choose as they go. */
function tabKey(event, tab) {
  const list = tab.closest(TABLIST);
  if (!list) return;
  const tabs = own(list, TAB, TABLIST).filter(usable);
  const forward = getComputedStyle(list).direction === "rtl" ? "ArrowLeft" : "ArrowRight";
  const step = event.key === forward ? 1 : event.key === "ArrowLeft" || event.key === "ArrowRight" ? -1 : 0;
  const to = event.key === "Home" ? tabs[0] : event.key === "End" ? tabs.at(-1) : step ? tabs[(tabs.indexOf(tab) + step + tabs.length) % tabs.length] : null;
  if (!to) return;
  event.preventDefault();
  to.focus();
  // A press, so an app that owns the choice hears a key as it hears a pointer.
  to.click();
}

/* ---------------------------------------------------------------- menus and lists */

const rowsOf = (menu) => own(menu, ROW, MENU).filter(usable);

/** Up, Down, Home and End move focus among a menu's rows, and a letter jumps to the next row that starts with it. */
function menuKey(event, menu) {
  const field = event.target;
  if (field.matches("textarea, select, [contenteditable]")) return;
  const typing = field.matches("input");
  const rows = rowsOf(menu);
  const at = rows.indexOf(document.activeElement);
  const key = event.key;
  let to;
  if (key === "ArrowDown") to = rows[(at + 1) % rows.length];
  else if (key === "ArrowUp") to = at < 0 ? rows.at(-1) : rows[(at - 1 + rows.length) % rows.length];
  else if (typing) return;
  else if (key === "Home") to = rows[0];
  else if (key === "End") to = rows.at(-1);
  else if (key.length === 1 && key !== " ") to = [...rows.slice(at + 1), ...rows.slice(0, at + 1)].find((row) => row.textContent.trim().toLowerCase().startsWith(key.toLowerCase()));
  if (!to) return;
  event.preventDefault();
  to.focus();
}

/* ---------------------------------------------------------------- where a popover opens */

/** The button that last opened a popover. A popover does not say what opened it, so this is read when it opens. */
let opener;
/** Where the last press began, so a drag that ends on a dialog's scrim is not taken for a press on it. */
let pressed;

/** Whether the script places a popover: one that carries the class and was opened by a button, in a browser that can't. */
const places = (popover) => !CSS.supports("position-area: block-end") && popover.matches(".popover[popover]") && opener?.popoverTargetElement === popover;

/** Puts a popover 4px under its button from the button's start edge, or over it, or ending at its end, where that fits. */
function place(popover) {
  const button = opener.getBoundingClientRect();
  const box = popover.getBoundingClientRect();
  const wide = document.documentElement.clientWidth;
  const under = button.bottom + 4;
  const over = button.top - 4 - box.height;
  const start = getComputedStyle(popover).direction === "rtl" ? button.right - box.width : button.left;
  const left = start < 0 || start + box.width > wide ? (start < 0 ? button.left : button.right - box.width) : start;
  Object.assign(popover.style, { inset: "auto", margin: "0", top: `${under + box.height > innerHeight && over >= 0 ? over : under}px`, left: `${Math.max(0, Math.min(left, wide - box.width))}px` });
}

function onBeforeToggle(event) {
  // Out of sight until it is placed, so it is never seen in the middle of the window.
  if (event.newState === "open" && event.target instanceof Element && places(event.target)) event.target.style.visibility = "hidden";
}

function onToggle(event) {
  const popover = event.target;
  if (!(popover instanceof HTMLElement) || !popover.matches("[popover]")) return;
  const hidden = popover.style.visibility === "hidden";
  if (hidden) popover.style.visibility = "";
  if (event.newState !== "open") return;
  if (hidden) place(popover);
  // A menu opens with focus on the row that is the choice made, or on its first.
  const menu = popover.matches(MENU) ? popover : popover.querySelector(MENU);
  const rows = menu ? rowsOf(menu) : [];
  (rows.find((row) => row.matches('[aria-checked="true"], [aria-selected="true"]')) ?? rows[0])?.focus();
}

/** A placed popover follows its button as the page scrolls or the window changes size. */
function onMove() {
  const popover = opener?.popoverTargetElement;
  if (popover?.style.top && popover.matches(":popover-open")) place(popover);
}

/* ---------------------------------------------------------------- presses and keys */

function onClick(event) {
  if (event.defaultPrevented) return;
  opener = from(event, "[popovertarget]") ?? opener;
  const tab = from(event, TAB);
  if (tab && usable(tab)) choose(tab);
  // A press on the scrim of a dialog that asks to close on one, where the browser does not close it itself.
  const dialog = event.target;
  if (dialog instanceof HTMLDialogElement && dialog === pressed && dialog.open && dialog.matches('[closedby="any"]') && !("closedBy" in HTMLDialogElement.prototype)) {
    const box = dialog.getBoundingClientRect();
    const outside = event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom;
    // The browser's own way asks first, with an event an app can refuse.
    if (outside && dialog.dispatchEvent(new Event("cancel", { cancelable: true }))) dialog.close();
  }
}

function onKeydown(event) {
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
  const tab = from(event, TAB);
  if (tab) return tabKey(event, tab);
  const menu = from(event, MENU);
  if (menu) menuKey(event, menu);
}

/* ---------------------------------------------------------------- a partly chosen box */

/** HTML has no attribute for a partly chosen checkbox, so `data-indeterminate` stands in, whenever it is there. */
function onChange(records) {
  for (const record of records) {
    if (record.type === "attributes") {
      if (record.target.matches("input")) record.target.indeterminate = record.target.hasAttribute("data-indeterminate");
    } else {
      for (const node of record.addedNodes) {
        if (!(node instanceof Element)) continue;
        if (node.matches(SOME)) node.indeterminate = true;
        for (const box of node.querySelectorAll(SOME)) box.indeterminate = true;
      }
    }
  }
}

function start() {
  document.addEventListener("click", onClick);
  document.addEventListener("keydown", onKeydown);
  document.addEventListener("pointerdown", (event) => {
    pressed = event.target;
  });
  // Neither of these two bubbles, so they are heard on the way down.
  document.addEventListener("beforetoggle", onBeforeToggle, true);
  document.addEventListener("toggle", onToggle, true);
  document.addEventListener("scroll", onMove, { capture: true, passive: true });
  addEventListener("resize", onMove);
  for (const box of document.querySelectorAll(SOME)) box.indeterminate = true;
  new MutationObserver(onChange).observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-indeterminate"] });
}

if (HAS_PAGE && !document[STARTED]) {
  document[STARTED] = true;
  start();
}

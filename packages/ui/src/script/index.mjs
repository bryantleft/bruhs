/**
 * @bruhs/theme/script: the theme's one optional script. Nothing in the stylesheet needs it.
 *
 * A page loads it once. It listens on the document, so it works on markup that arrives later and through a router
 * that swaps the page. It acts on any tab list, menu or list by its role, and on what carries one of its attributes.
 * What sits inside an element marked `data-bruhs="off"` is left to whoever runs it. What it changes is attributes
 * the page can read: `aria-selected`, `aria-activedescendant`, `tabindex`, `hidden`, `data-leaving`. On a server it
 * does nothing.
 */

/** Whether there is a page. Without one the module only exports its two functions, which then do nothing. */
const HAS_PAGE = typeof document !== "undefined";
/**
 * Set on the document by the first copy of this module to start, so a second copy adds no listeners. It holds the
 * toasts that are waiting their turn and the ones the script made, so two copies keep one line and know their own.
 */
const STARTED = Symbol.for("bruhs.script");

const TABLIST = '[role="tablist"]';
const TAB = '[role="tab"]';
const MENU = '[role="menu"], [role="listbox"]';
const ROW = '[role^="menuitem"], [role="option"]';
/** A framework writes a false value of a data attribute out as the word, which marks nothing. */
const SOME = 'input[data-indeterminate]:not([data-indeterminate="false"])';
/** Whatever sits inside this is another library's, or the app's own, to run. */
const OFF = '[data-bruhs="off"]';
const PALETTE = "dialog.palette";
const OPTION = '[role="option"]';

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

/**
 * Shows a toast: a message that leaves by itself, in the page's `toaster` or one made for it. Three show at once and
 * the rest wait their turn. `tone` and `icon` are classes, written whole where the app calls this, since a stylesheet
 * built by Tailwind holds a utility only where it has read its name.
 */
export function toast(text, { tone, icon, action, duration = action ? 10000 : 5000 } = {}) {
  if (!HAS_PAGE) return { dismiss() {} };
  const { waiting, toasts } = document[STARTED];
  const made = document.createElement("div");
  toasts.add(made);
  made.className = tone ? `toast ${tone}` : "toast";
  // What went wrong is said at once. Anything else waits for a pause.
  const urgent = tone?.endsWith("-critical");
  made.setAttribute("role", urgent ? "alert" : "status");
  if (icon) made.appendChild(document.createElement("span")).className = icon;
  const words = made.appendChild(document.createElement("p"));
  words.textContent = text;
  const button = (press) => {
    const added = made.appendChild(document.createElement("button"));
    added.type = "button";
    added.className = "btn btn-ghost btn-sm";
    added.addEventListener("click", press);
    return added;
  };
  // Zero, or anything that is no length of time, keeps it until it is dismissed.
  const stays = !(duration > 0);
  // The clock: what is left of its time, held while the pointer or focus is on it and while nobody can see the page.
  let [timer, left, since, over, inside, gone, back] = [0, duration, 0, false, false, false, null];
  const hold = () => {
    if (!timer) return;
    clearTimeout(timer);
    timer = 0;
    left -= Date.now() - since;
  };
  const run = () => {
    if (gone || stays || timer || over || inside || document.hidden || !made.isConnected) return;
    since = Date.now();
    timer = setTimeout(dismiss, Math.max(left, 0));
  };
  const show = () => {
    const box = corner();
    // A screen reader says what changes in a status that is already there, and may pass over one that arrives
    // holding its words. So the words are kept from it for a moment, and what a person sees does not wait.
    if (!urgent) {
      words.setAttribute("aria-hidden", "true");
      setTimeout(() => words.removeAttribute("aria-hidden"), 100);
    }
    box.append(made);
    lift(box);
    run();
  };
  async function dismiss() {
    if (gone) return;
    gone = true;
    // It is no longer one to move with the others when a dialog opens or closes.
    toasts.delete(made);
    hold();
    if (waiting.includes(show)) return void waiting.splice(waiting.indexOf(show), 1);
    // Focus goes back where it came from, not to the top of the page.
    if (made.contains(document.activeElement) && back?.isConnected) back.focus();
    made.style.animation = "";
    await leave(made);
    const box = made.parentElement;
    made.remove();
    if (waiting.length) next();
    if (box) tidy(box);
  }
  if (action) {
    button(() => {
      // Whatever the action does, the toast has done its part.
      try {
        action.run();
      } finally {
        dismiss();
      }
    }).textContent = action.label;
  }
  // One that stays needs a way out. The button is empty: the stylesheet draws its cross.
  if (stays) button(dismiss).setAttribute("aria-label", corner().dataset.dismiss ?? "Dismiss");
  made.addEventListener("pointerenter", () => {
    over = true;
    hold();
  });
  made.addEventListener("pointerleave", () => {
    over = false;
    run();
  });
  made.addEventListener("focusin", (event) => {
    if (!inside) back = event.relatedTarget;
    inside = true;
    hold();
  });
  made.addEventListener("focusout", (event) => {
    inside = made.contains(event.relatedTarget);
    run();
  });
  // The page was hidden or shown, or the toast was moved to another corner, where no pointer or focus came with it.
  made.addEventListener("bruhs:clock", (event) => {
    if (event.detail) over = inside = false;
    if (document.hidden) hold();
    else run();
  });
  waiting.push(show);
  next();
  return { dismiss };
}

/**
 * Shows the toasts that are waiting, in the order they were made, while fewer than three are on show. The page is
 * asked how many there are each time, so a corner that a router took away is not counted.
 */
function next() {
  const { waiting, settled } = document[STARTED];
  // What the page changed a moment ago is heard first: a corner just taken away has its toasts back before any is
  // counted, and a dialog just opened has them inside it.
  settled();
  while (waiting.length && corner().querySelectorAll(".toast:not([data-leaving])").length < 3) waiting.shift()();
}

/** The dialog that is open over the page. Everything outside it is out of reach of a press and of a screen reader. */
const modal = () => [...document.querySelectorAll("dialog:modal")].pop();

/**
 * The corner toasts stack in. A page's own is used where it is fixed to the window: one set in the flow of a page is
 * there for show, and one inside a closed dialog can't be seen. While a dialog is open over the page the corner is
 * one inside that dialog: the dialog's own, or one the script makes there, which stands where the page's own does.
 * With no dialog open and no corner on the page, one is made at the end of the page, and made again if a router
 * takes it away.
 */
function corner() {
  const top = modal();
  const all = [...document.querySelectorAll(".toaster")].filter((found) => getComputedStyle(found).position === "fixed" && !found.closest("dialog:not([open])"));
  const pages = all.find((found) => !found.closest("dialog"));
  let box = top ? all.find((found) => top.contains(found)) : (pages ?? all[0]);
  if (!box) {
    // A copy of the page's own carries its classes, its name and its word for Dismiss.
    box = pages?.cloneNode(false) ?? document.createElement("div");
    box.removeAttribute("id");
    if (!pages) {
      box.className = "toaster";
      box.setAttribute("role", "region");
      box.setAttribute("aria-label", "Notifications");
    }
    // One the script put in a dialog is taken out again when it empties, so the dialog is left as its app made it.
    if (top) box.setAttribute("data-made", "");
    (top ?? document.body).append(box);
  }
  return box;
}

/** Lifts the corner into the top layer, where it is drawn over what else is there. */
function lift(box) {
  if (!box.showPopover) return;
  if (box.popover !== "manual") box.popover = "manual";
  if (!box.matches(":popover-open")) box.showPopover();
}

/** An empty corner draws nothing, and one the script made inside a dialog goes when it empties. */
function tidy(box) {
  if (box.children.length) return;
  if (box.hasAttribute("data-made")) box.remove();
  else if (box.showPopover && box.matches(":popover-open")) box.hidePopover();
}

/**
 * Brings the script's toasts to the corner that is in reach: into a dialog that has opened over them, back to the
 * page when it closes, and out of a dialog or a page that was taken away with them inside. None enters again.
 */
function settle(strays) {
  const { toasts } = document[STARTED];
  const mine = [...strays].filter((made) => toasts.has(made));
  if (!mine.length) return;
  const box = corner();
  for (const made of mine) {
    const was = made.parentElement;
    if (was === box) continue;
    made.style.animation = "none";
    box.append(made);
    made.dispatchEvent(new CustomEvent("bruhs:clock", { detail: 1 }));
    if (was?.isConnected) tidy(was);
  }
  lift(box);
}

/** The element an event came from, or its nearest ancestor that matches, unless it is inside what is marked off. */
const from = (event, selector) => {
  const found = event.target instanceof Element ? event.target.closest(selector) : null;
  return found?.closest(OFF) ? null : found;
};
/** Whether a tab or a row can be chosen: not disabled, and drawn. One that a class hides takes no room. */
const usable = (item) => !item.disabled && !item.hidden && item.getAttribute("aria-disabled") !== "true" && item.getClientRects().length > 0;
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

/* ---------------------------------------------------------------- the command palette */

const fieldOf = (palette) => palette.querySelector(".palette-field input");
const optionsOf = (palette) => [...palette.querySelectorAll(OPTION)].filter(usable);
const marked = (row) => row.getAttribute("aria-selected") === "true";

/**
 * Marks one row as the one the keys are on, names it to the field, and says so on the list when the mark moved.
 * Focus stays in the field, so the mark is all there is to say where the keys are.
 */
function mark(palette, row, scroll = true) {
  const moved = row && !marked(row);
  for (const other of palette.querySelectorAll(OPTION)) write(other, "aria-selected", String(other === row));
  const field = fieldOf(palette);
  if (row) {
    row.id ||= `bruhs-${Math.random().toString(36).slice(2, 8)}`;
    if (field) write(field, "aria-activedescendant", row.id);
    if (scroll) row.scrollIntoView({ block: "nearest" });
  } else field?.removeAttribute("aria-activedescendant");
  if (moved) row.closest(".palette-list")?.dispatchEvent(new CustomEvent("bruhs:select", { bubbles: true, detail: { item: row } }));
}

/** Leaves the rows that hold every word typed, in their own words or their keywords, and hides a group with none left. */
function sift(palette) {
  const typed = fieldOf(palette)?.value.trim() ?? "";
  const words = typed.toLowerCase().split(/\s+/).filter(Boolean);
  for (const row of palette.querySelectorAll(OPTION)) {
    const holds = `${row.textContent} ${row.dataset.keywords ?? ""}`.toLowerCase();
    row.hidden = !words.every((word) => holds.includes(word));
  }
  for (const heading of palette.querySelectorAll(".palette-heading")) {
    let any = false;
    for (let next = heading.nextElementSibling; next && !next.matches(".palette-heading"); next = next.nextElementSibling) any ||= next.matches(OPTION) && !next.hidden;
    heading.hidden = !any;
  }
  // By the attribute, since a row in a list that is hidden is not drawn whatever it holds.
  const any = [...palette.querySelectorAll(OPTION)].some((row) => !row.hidden);
  const list = palette.querySelector(".palette-list");
  if (list) list.hidden = !any;
  const status = palette.querySelector(".palette-status");
  if (status) status.textContent = any ? "" : `Nothing matches ${typed.slice(0, 40)}.`;
  mark(palette, optionsOf(palette)[0]);
}

/** A palette that has just opened: one the script filters starts over, and any has a row marked. */
function opened(palette) {
  const field = fieldOf(palette);
  if (!palette.matches("[data-filter]")) return mark(palette, optionsOf(palette).find(marked) ?? optionsOf(palette)[0]);
  if (field) field.value = "";
  sift(palette);
}

/**
 * Down and Up move the mark through the rows on show, and Enter in the field presses the marked one. Enter on
 * anything else in the palette, such as its close button, is that thing's own.
 */
function paletteKey(event, palette) {
  const rows = optionsOf(palette);
  const at = rows.findIndex(marked);
  const field = fieldOf(palette);
  const step = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? (at < 0 ? 0 : -1) : null;
  if (step !== null && rows.length) mark(palette, rows[(at + step + rows.length) % rows.length]);
  else if (event.key === "Enter" && event.target === field && rows[at]) rows[at].click();
  else return;
  event.preventDefault();
  if (palette.open) field?.focus();
}

/* ---------------------------------------------------------------- where a popover opens */

/** The button that last opened a popover. A popover does not say what opened it, so this is read when it opens. */
let opener;
/** Where the last press began, so a drag that ends on a dialog's scrim is not taken for a press on it. */
let pressed;

/** Whether the script places a popover: one that carries the class and was opened by a button, in a browser that can't. */
const places = (popover) => !CSS.supports("position-area: block-end") && popover.matches(".popover[popover]") && opener?.popoverTargetElement === popover;

/** The popovers the script has placed, whose placing it takes off again when they close. */
const placed = new WeakSet();

/** Puts a popover 4px under its button from the button's start edge, or over it, or ending at its end, where that fits. */
function place(popover) {
  placed.add(popover);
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
  const popover = event.target;
  if (event.newState !== "open" || !(popover instanceof HTMLElement) || !places(popover)) return;
  // Out of sight until it is placed, so it is never seen in the middle of the window. The mark says the script hid
  // it: an app that shows a popover out of sight to measure it has not asked for it to be shown.
  popover.style.visibility = "hidden";
  popover.setAttribute("data-placing", "");
}

function onToggle(event) {
  const popover = event.target;
  if (!(popover instanceof HTMLElement) || !popover.matches("[popover]")) return;
  const mine = popover.hasAttribute("data-placing");
  if (mine) {
    popover.removeAttribute("data-placing");
    popover.style.visibility = "";
  }
  if (event.newState !== "open") {
    // A closed popover carries no place the script worked out: an app or a page that reads it back gets its markup.
    if (placed.delete(popover)) {
      for (const property of ["inset", "margin"]) popover.style.removeProperty(property);
      if (!popover.style.length) popover.removeAttribute("style");
    }
    return;
  }
  if (mine && places(popover)) place(popover);
  // A menu that its button opened opens with focus on the row that is the choice made, or on its first. One that a
  // script showed, such as a list under a field, and one that opened with focus already inside it, keep theirs.
  if (opener?.popoverTargetElement !== popover || popover.contains(document.activeElement)) return;
  const menu = popover.matches(MENU) ? popover : popover.querySelector(MENU);
  const rows = menu ? rowsOf(menu) : [];
  (rows.find((row) => row.matches('[aria-checked="true"], [aria-selected="true"]')) ?? rows[0])?.focus();
}

/** A popover the script placed follows its button as the page scrolls or the window changes size. */
function onMove() {
  const popover = opener?.popoverTargetElement;
  if (popover && places(popover) && popover.matches(":popover-open")) place(popover);
}

/* ---------------------------------------------------------------- presses and keys */

function onClick(event) {
  // A press on a palette's row closes the palette, unless the row says to stay. The row's own doing comes first, and
  // a router that takes a link's press over has still had the row pressed.
  const option = from(event, `${PALETTE} ${OPTION}`);
  if (option && usable(option)) {
    if (option.hasAttribute("data-keep-open")) fieldOf(option.closest(PALETTE))?.focus();
    else option.closest(PALETTE).close();
  }
  if (event.defaultPrevented) return;
  opener = from(event, "[popovertarget]") ?? opener;
  const tab = from(event, TAB);
  if (tab && usable(tab)) choose(tab);
  // A press on the scrim of a dialog that asks to close on one, where the browser does not close it itself.
  const dialog = event.target;
  if (dialog instanceof HTMLDialogElement && dialog === pressed && dialog.open && dialog.matches('[closedby="any"]') && !dialog.closest(OFF) && !("closedBy" in HTMLDialogElement.prototype)) {
    const box = dialog.getBoundingClientRect();
    const outside = event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom;
    // The browser's own way asks first, with an event an app can refuse.
    if (outside && dialog.dispatchEvent(new Event("cancel", { cancelable: true }))) dialog.close();
  }
}

function onKeydown(event) {
  // The key that ends a word being composed is the word's. Safari sends it as code 229 with no composition going on.
  if (event.defaultPrevented || event.isComposing || event.keyCode === 229) return;
  // F8 moves focus to the toasts: to the newest one's button, or to their corner, which then takes focus itself.
  if (event.key === "F8") {
    const { toasts } = document[STARTED];
    const box = [...document.querySelectorAll(".toaster > .toast")].filter((made) => toasts.has(made)).pop()?.parentElement;
    if (!box) return;
    event.preventDefault();
    box.tabIndex = -1;
    return ([...box.querySelectorAll("button")].pop() ?? box).focus();
  }
  // Command or Control and a palette's own key opens that palette, or closes it.
  if ((event.metaKey || event.ctrlKey) && !event.altKey && !event.shiftKey && /^[a-z0-9]$/i.test(event.key)) {
    const keyed = document.querySelector(`${PALETTE}[data-hotkey="${event.key}" i]`);
    if (!keyed) return;
    event.preventDefault();
    return keyed.open ? keyed.close() : keyed.showModal();
  }
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  const palette = from(event, PALETTE);
  if (palette) return paletteKey(event, palette);
  const tab = from(event, TAB);
  if (tab) return tabKey(event, tab);
  const menu = from(event, MENU);
  if (menu) menuKey(event, menu);
}

/* ---------------------------------------------------------------- a partly chosen box */

/**
 * What the page's own changes ask of the script. HTML has no attribute for a partly chosen checkbox, so
 * `data-indeterminate` stands in, whenever it is there. A palette that opens starts over, and one whose rows change
 * while it is open keeps a row marked.
 */
function onChange(records) {
  const redrawn = new Set();
  for (const record of records) {
    const target = record.target;
    if (record.attributeName === "open") {
      if (target.matches(PALETTE) && target.open && !target.closest(OFF)) opened(target);
      // A dialog opened over the toasts, or one that held them closed: they go where they can be reached.
      if (target.matches("dialog")) settle(document.querySelectorAll(".toaster > .toast"));
    } else if (record.type === "attributes") {
      if (target.matches("input")) target.indeterminate = target.matches(SOME);
    } else {
      redrawn.add(target.closest?.(`${PALETTE}[open]`));
      // Toasts inside something that was taken out of the page, as a framework drops a dialog and a router a page.
      for (const node of record.removedNodes) if (node instanceof Element) settle(node.querySelectorAll(".toast"));
      for (const node of record.addedNodes) {
        if (!(node instanceof Element)) continue;
        if (node.matches(SOME)) node.indeterminate = true;
        for (const box of node.querySelectorAll(SOME)) box.indeterminate = true;
      }
    }
  }
  // Rows that an app drew again in an open palette: its first is marked unless the app marked one, and the field
  // is told which. The list is not scrolled, since a person may be reading further down it.
  for (const palette of redrawn) if (palette && !palette.closest(OFF)) mark(palette, optionsOf(palette).find(marked) ?? optionsOf(palette)[0], false);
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
  document.addEventListener("input", (event) => {
    const palette = from(event, `${PALETTE}[data-filter]`);
    if (palette && event.target === fieldOf(palette)) sift(palette);
  });
  // The pointer marks the row it moves over. A row that scrolls under a pointer at rest is left alone, and so is
  // one under a finger, which is scrolling the list or about to press.
  document.addEventListener("pointermove", (event) => {
    const option = event.pointerType !== "touch" && (event.movementX || event.movementY) ? from(event, `${PALETTE} ${OPTION}`) : null;
    if (option && usable(option) && !marked(option)) mark(option.closest(PALETTE), option, false);
  });
  // Each toast keeps its own clock, and hears here that the page was hidden or shown.
  document.addEventListener("visibilitychange", () => {
    for (const made of document.querySelectorAll(".toast")) made.dispatchEvent(new Event("bruhs:clock"));
  });
  for (const box of document.querySelectorAll(SOME)) box.indeterminate = true;
  const changes = new MutationObserver(onChange);
  changes.observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-indeterminate", "open"] });
  // For a copy of the module that did not start: it asks this one to hear what is waiting to be heard.
  document[STARTED].settled = () => onChange(changes.takeRecords());
}

if (HAS_PAGE && !document[STARTED]) {
  document[STARTED] = { waiting: [], toasts: new WeakSet(), settled() {} };
  start();
}

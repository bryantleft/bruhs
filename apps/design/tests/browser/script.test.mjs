// What the theme's optional script does on a page: tabs, menus, where a popover opens where the browser can't place
// one, a dialog that closes on a press outside, a partly chosen box, and waiting for something to leave. Keys only,
// unless a test says otherwise. Run with: pnpm run build && pnpm run test:browser
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, describe, test } from "node:test";
import { findChrome, launch } from "./drive.mjs";

const skip = findChrome() ? false : "no Chrome on this machine: set CHROME_PATH to run the browser tests";
/** The module as a page can import it a second time, to reach its two functions. */
const MODULE = `data:text/javascript;base64,${readFileSync(new URL("../../../../packages/ui/src/script/index.mjs", import.meta.url)).toString("base64")}`;
const active = `(document.activeElement?.id || document.activeElement?.textContent.trim().replace(/\\s+/g, " ").slice(0, 24) || document.activeElement?.tagName)`;

describe("tabs, with the keyboard alone", { skip }, () => {
  /** @type {NonNullable<Awaited<ReturnType<typeof launch>>>} */
  let desk;
  before(async () => {
    desk = await launch();
  });
  after(() => desk?.close());

  const STATE = `JSON.stringify((() => { const list = document.querySelector('[data-page-main] [data-demo-preview] [role="tablist"]'); return { focus: ${active}, tabs: [...list.querySelectorAll('[role="tab"]')].map((tab) => [tab.id, tab.getAttribute("aria-selected"), tab.getAttribute("tabindex")]), shown: [...list.parentElement.querySelectorAll('[role="tabpanel"]')].filter((panel) => !panel.hidden).map((panel) => panel.id), selects: window.__selects }; })())`;
  /** Puts focus just before the demo's tab list and listens for the script's event. */
  const start = async () => {
    await desk.open("/navigation");
    await desk.run(`(() => { window.__selects = []; document.addEventListener("bruhs:select", (event) => window.__selects.push([event.target.getAttribute("role"), event.detail.item.id])); document.querySelector('#tabs a[href="#tabs"]').focus(); })()`);
    assert.equal(await desk.run(`document.activeElement.getAttribute("href")`), "#tabs", "focus is not on the Tabs section's own link");
  };
  const state = () => desk.run(STATE).then(JSON.parse);

  test("Tab reaches the chosen tab and no other, and Right chooses the next one and shows its panel", async () => {
    await start();
    await desk.key("Tab");
    assert.equal((await state()).focus, "tab-size");
    await desk.key("ArrowRight");
    const got = await state();
    assert.equal(got.focus, "tab-kind");
    assert.deepEqual(got.tabs, [["tab-size", "false", "-1"], ["tab-kind", "true", "0"], ["tab-age", "false", "-1"], ["tab-owner", "false", "-1"]]);
    assert.deepEqual(got.shown, ["panel-kind"]);
    // The list says what was chosen, once.
    assert.deepEqual(got.selects, [["tablist", "tab-kind"]]);
    // Tab leaves the list for the panel, and does not stop at another tab.
    await desk.key("Tab");
    assert.equal((await state()).focus, "panel-kind");
  });

  test("End, Home and the arrows pass over a tab that is disabled, and go round at each end", async () => {
    await start();
    await desk.key("Tab");
    await desk.key("End");
    assert.equal((await state()).focus, "tab-age", "End stopped on a disabled tab, or short of the last");
    await desk.key("ArrowRight");
    assert.equal((await state()).focus, "tab-size", "Right from the last tab did not go round to the first");
    await desk.key("ArrowLeft");
    assert.equal((await state()).focus, "tab-age", "Left from the first tab did not go round to the last");
    await desk.key("Home");
    const got = await state();
    assert.equal(got.focus, "tab-size");
    assert.deepEqual(got.shown, ["panel-size"]);
    assert.deepEqual(got.selects.map(([, id]) => id), ["tab-age", "tab-size", "tab-age", "tab-size"]);
  });

  test("a press chooses a tab too, and a press on a disabled tab or on the chosen one changes nothing", async () => {
    await start();
    await desk.click("#tab-age");
    assert.deepEqual((await state()).shown, ["panel-age"]);
    await desk.click("#tab-age");
    await desk.run(`document.getElementById("tab-owner").click()`);
    const got = await state();
    assert.deepEqual(got.shown, ["panel-age"]);
    assert.deepEqual(got.selects, [["tablist", "tab-age"]], "a press that changed nothing was announced");
  });

  test("a tab list that arrives after the page has loaded works with no second start", async () => {
    await start();
    await desk.run(`(() => { const host = document.createElement("div"); host.innerHTML = '<div class="tabs" role="tablist" aria-label="Late"><button type="button" class="tab" role="tab" id="late-a" aria-controls="late-panel-a" aria-selected="true">One</button><button type="button" class="tab" role="tab" id="late-b" aria-controls="late-panel-b" aria-selected="false" tabindex="-1">Two</button></div><div role="tabpanel" id="late-panel-a" aria-labelledby="late-a">A</div><div role="tabpanel" id="late-panel-b" aria-labelledby="late-b" hidden>B</div>'; document.querySelector("[data-page-main]").append(host); document.getElementById("late-a").focus(); })()`);
    await desk.key("ArrowRight");
    const got = JSON.parse(await desk.run(`JSON.stringify([${active}, document.getElementById("late-b").getAttribute("aria-selected"), document.getElementById("late-panel-a").hidden, document.getElementById("late-panel-b").hidden])`));
    assert.deepEqual(got, ["late-b", "true", true, false]);
  });

  test("an app that owns the choice is not fought: what the script wrote, written again, changes nothing, and a press the app prevents chooses nothing", async () => {
    await start();
    await desk.click("#tab-kind");
    // A framework renders the same attributes after the press. The script must have nothing left to say.
    const changes = await desk.run(`(async () => { const list = document.querySelector('[data-page-main] [data-demo-preview] [role="tablist"]'); const seen = []; const watch = new MutationObserver((records) => seen.push(...records.map((record) => record.attributeName))); watch.observe(list.parentElement, { attributes: true, subtree: true }); for (const tab of list.querySelectorAll('[role="tab"]')) { tab.setAttribute("aria-selected", tab.getAttribute("aria-selected")); tab.setAttribute("tabindex", tab.getAttribute("tabindex")); } await new Promise((done) => setTimeout(done, 80)); const mine = seen.length; seen.length = 0; document.getElementById("tab-kind").click(); await new Promise((done) => setTimeout(done, 80)); watch.disconnect(); return JSON.stringify({ mine, again: seen }); })()`).then(JSON.parse);
    assert.equal(changes.mine, 8, "the test's own writes were not seen");
    assert.deepEqual(changes.again, [], "a second press on the chosen tab wrote attributes again");
    // And an app that says no to a press is obeyed.
    await desk.run(`document.querySelector('[data-page-main] [data-demo-preview] [role="tablist"]').addEventListener("click", (event) => event.preventDefault(), { once: true })`);
    await desk.click("#tab-age");
    assert.deepEqual((await state()).shown, ["panel-kind"]);
  });

  test("going to another page and back leaves the document with the listeners it had, and the tabs still work", async () => {
    await start();
    const count = async () => Object.fromEntries(await Promise.all(["keydown", "click", "toggle"].map(async (type) => [type, await desk.listeners("document", type)])));
    const first = await count();
    await desk.click('[data-sidebar] a[href="/tables"]');
    await desk.until(`location.pathname === "/tables" && document.querySelector("h1")?.textContent.trim() === "Tables"`);
    // Back, by the history, which the router also answers: a press on a link is lost while one page crosses to the next.
    await desk.run("history.back()");
    await desk.until(`location.pathname === "/navigation" && Boolean(document.getElementById("tab-size"))`);
    assert.deepEqual(await count(), first);
    // A second copy of the module, as a page gets when two bundles each carry it, adds none either.
    await desk.run(`import(${JSON.stringify(MODULE)}).then(() => import(${JSON.stringify(`${MODULE}#again`)}))`);
    assert.deepEqual(await count(), first);
    await desk.run(`document.getElementById("tab-size").focus()`);
    await desk.key("ArrowRight");
    assert.deepEqual((await state()).shown, ["panel-kind"]);
  });
});

describe("a menu, with the keyboard alone", { skip }, () => {
  /** @type {NonNullable<Awaited<ReturnType<typeof launch>>>} */
  let desk;
  before(async () => {
    desk = await launch();
  });
  after(() => desk?.close());

  const open = async (id) => {
    await desk.run(`document.querySelector('[data-demo-preview] [popovertarget="${id}"]:not([popovertargetaction])').focus()`);
    await desk.key("Enter");
    await desk.until(`document.getElementById("${id}").matches(":popover-open") && document.getElementById("${id}").contains(document.activeElement)`);
  };
  const focus = () => desk.run(active);

  test("Enter on its button opens it with focus on the checked row, and Down, Up, Home and End move among the rows that can be used", async () => {
    await desk.open("/overlays");
    await open("format-menu");
    assert.equal(await focus(), "Class");
    await desk.key("ArrowDown");
    assert.equal(await focus(), "Variable");
    await desk.key("End");
    assert.equal(await focus(), "Hex", "End stopped on a disabled row, or short of the last");
    await desk.key("ArrowDown");
    assert.equal(await focus(), "Class", "Down from the last row did not go round");
    await desk.key("ArrowUp");
    assert.equal(await focus(), "Hex");
    await desk.key("Home");
    assert.equal(await focus(), "Class");
  });

  test("a letter jumps to the next row that starts with it, and Escape closes the menu and gives focus back to its button", async () => {
    await desk.open("/overlays");
    await open("format-menu");
    await desk.key("h");
    assert.equal(await focus(), "Hex");
    await desk.key("v");
    assert.equal(await focus(), "Variable");
    // No row starts with it, or the one that does can't be used: focus stays.
    await desk.key("z");
    await desk.key("s");
    assert.equal(await focus(), "Variable");
    await desk.key("Escape");
    await desk.until(`!document.getElementById("format-menu").matches(":popover-open")`);
    assert.equal(await desk.run(`document.activeElement.getAttribute("popovertarget")`), "format-menu");
  });

  test("a menu with nothing checked opens on its first row that can be used, and Enter on a row runs it and closes the menu", async () => {
    await desk.open("/overlays");
    await open("file-menu");
    assert.equal(await focus(), "Rename");
    await desk.key("ArrowDown");
    await desk.key("ArrowDown");
    assert.equal(await focus(), "Move to Trash", "Down stopped on a row that is disabled");
    await desk.key("Enter");
    await desk.until(`!document.getElementById("file-menu").matches(":popover-open")`);
    assert.equal(await desk.run(`document.activeElement.getAttribute("popovertarget")`), "file-menu", "focus did not go back to the button");
  });

  test("choosing a row of the second menu checks it, and the menu opens on that row next time", async () => {
    await desk.open("/overlays");
    await open("format-menu");
    await desk.key("ArrowDown");
    await desk.key("Enter");
    await desk.until(`!document.getElementById("format-menu").matches(":popover-open")`);
    assert.deepEqual(JSON.parse(await desk.run(`JSON.stringify([...document.querySelectorAll("#format-menu [role=menuitemradio]")].map((row) => row.getAttribute("aria-checked")))`)), ["false", "true", "false", "false"]);
    await open("format-menu");
    assert.equal(await focus(), "Variable");
  });

  test("typing in a field inside a menu types, and jumps to no row", async () => {
    await desk.open("/overlays");
    await desk.run(`(() => { const host = document.createElement("div"); host.innerHTML = '<div role="menu" aria-label="Probe" class="popover static"><input id="menu-field" class="input input-sm" aria-label="Filter" /><button type="button" class="menu-item" role="menuitem">Duplicate</button></div>'; document.querySelector("[data-page-main]").prepend(host); document.getElementById("menu-field").focus(); })()`);
    await desk.key("d");
    assert.deepEqual(JSON.parse(await desk.run(`JSON.stringify([document.activeElement.id, document.getElementById("menu-field").value])`)), ["menu-field", "d"]);
    // The arrows still move from the field to the rows.
    await desk.key("ArrowDown");
    assert.equal(await focus(), "Duplicate");
  });
});

describe("where a popover opens when the browser can't place it", { skip }, () => {
  /** @type {NonNullable<Awaited<ReturnType<typeof launch>>>} */
  let desk;
  before(async () => {
    desk = await launch();
  });
  after(() => desk?.close());

  // This Chrome can place a popover itself. It is told it can't, before the page's script asks, and the stylesheet's
  // own placing is taken off, which is what a browser without the feature never reads.
  const WITHOUT = `CSS.supports = new Proxy(CSS.supports, { apply: (target, self, args) => (/position-area/.test(args.join(" ")) ? false : Reflect.apply(target, self, args)) });`;
  const STRIP = `(() => { const style = document.createElement("style"); style.textContent = ".popover:popover-open { position-area: none !important; position-try-fallbacks: none !important; }"; document.head.append(style); })()`;
  const BOX = `((found) => { const r = found.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height }; })`;

  test("the script puts a menu 4px under the button that opened it, from the button's left edge, and it is never seen anywhere else", async () => {
    await desk.open("/overlays", { boot: WITHOUT });
    assert.equal(await desk.run(`CSS.supports("position-area: block-end")`), false);
    await desk.run(STRIP);
    // Every place the menu is painted while it opens, to catch one frame in the middle of the window.
    await desk.run(`(() => { window.__seen = []; const menu = document.getElementById("file-menu"); const watch = () => { if (menu.matches(":popover-open") && getComputedStyle(menu).visibility !== "hidden") { const r = menu.getBoundingClientRect(); window.__seen.push([Math.round(r.left), Math.round(r.top)]); } requestAnimationFrame(watch); }; requestAnimationFrame(watch); })()`);
    await desk.run(`document.querySelector('[data-demo-preview] [popovertarget="file-menu"]:not([popovertargetaction])').focus()`);
    await desk.key("Enter");
    await desk.until(`document.getElementById("file-menu").contains(document.activeElement)`);
    await desk.sleep(120);
    const got = JSON.parse(await desk.run(`JSON.stringify({ button: ${BOX}(document.querySelector('[data-demo-preview] [popovertarget="file-menu"]:not([popovertargetaction])')), menu: ${BOX}(document.getElementById("file-menu")), seen: window.__seen })`));
    assert.ok(Math.abs(got.menu.top - (got.button.bottom + 4)) < 0.6, `the menu starts at ${got.menu.top} under a button that ends at ${got.button.bottom}`);
    assert.ok(Math.abs(got.menu.left - got.button.left) < 0.6, `the menu starts at ${got.menu.left} across, and its button at ${got.button.left}`);
    assert.equal(got.menu.width, 256);
    assert.ok(got.seen.length > 2, "the menu was never seen");
    assert.equal(new Set(got.seen.map((place) => place.join())).size, 1, `the menu was painted in ${new Set(got.seen.map((place) => place.join())).size} places as it opened`);
  });

  test("it follows its button when the page scrolls, and opens above a button at the foot of the window, ending at its right edge", async () => {
    await desk.open("/overlays", { boot: WITHOUT });
    await desk.run(STRIP);
    await desk.click('[data-demo-preview] [popovertarget="file-menu"]:not([popovertargetaction])');
    await desk.until(`document.getElementById("file-menu").matches(":popover-open")`);
    await desk.run(`scrollBy({ top: 60, behavior: "instant" })`);
    await desk.sleep(120);
    const scrolled = JSON.parse(await desk.run(`JSON.stringify({ button: ${BOX}(document.querySelector('[data-demo-preview] [popovertarget="file-menu"]:not([popovertargetaction])')), menu: ${BOX}(document.getElementById("file-menu")) })`));
    assert.ok(Math.abs(scrolled.menu.top - (scrolled.button.bottom + 4)) < 0.6, `after a scroll the menu starts at ${scrolled.menu.top} under a button that ends at ${scrolled.button.bottom}`);
    await desk.key("Escape");
    try {
      await desk.run(`(() => { const host = document.createElement("div"); host.id = "low-probe"; host.innerHTML = '<button type="button" id="low-button" class="btn btn-soft" popovertarget="low-menu" style="position:fixed;bottom:12px;right:12px;z-index:99">More</button><div id="low-menu" popover class="popover w-64" role="menu" aria-label="More"><button type="button" class="menu-item" role="menuitem">Rename</button><button type="button" class="menu-item" role="menuitem">Duplicate</button></div>'; document.body.append(host); })()`);
      await desk.click("#low-button");
      await desk.until(`document.getElementById("low-menu").matches(":popover-open")`);
      await desk.sleep(120);
      const low = JSON.parse(await desk.run(`JSON.stringify({ button: ${BOX}(document.getElementById("low-button")), menu: ${BOX}(document.getElementById("low-menu")), window: [document.documentElement.clientWidth, innerHeight] })`));
      assert.ok(Math.abs(low.menu.bottom - (low.button.top - 4)) < 0.6, `at the foot of the window the menu ends at ${low.menu.bottom} over a button that starts at ${low.button.top}`);
      assert.ok(Math.abs(low.menu.right - low.button.right) < 0.6, `the menu ends at ${low.menu.right} across, and its button at ${low.button.right}`);
    } finally {
      await desk.run(`document.getElementById("low-probe")?.remove()`);
    }
  });

  test("a popover shown by a script alone, with no button that opened it, is left where the browser puts it", async () => {
    await desk.open("/overlays", { boot: WITHOUT });
    await desk.run(STRIP);
    const got = JSON.parse(await desk.run(`(async () => { const menu = document.getElementById("file-menu"); menu.showPopover(); await new Promise((done) => setTimeout(done, 150)); const out = { top: menu.style.top, left: menu.style.left }; menu.hidePopover(); return JSON.stringify(out); })()`));
    assert.deepEqual(got, { top: "", left: "" });
  });
});

describe("a dialog that a press outside closes, a partly chosen box, and waiting for a leaving", { skip }, () => {
  /** @type {NonNullable<Awaited<ReturnType<typeof launch>>>} */
  let desk;
  before(async () => {
    desk = await launch();
  });
  after(() => desk?.close());

  const DIALOG = `(() => { document.getElementById("any-probe")?.remove(); const dialog = document.createElement("dialog"); dialog.id = "any-probe"; dialog.className = "dialog"; dialog.setAttribute("closedby", "any"); dialog.setAttribute("aria-label", "Probe"); dialog.innerHTML = '<p>Words</p><button type="button" class="btn btn-soft" id="any-inside">Inside</button>'; document.body.append(dialog); dialog.showModal(); })()`;

  test("a press outside a dialog that asks for it closes the dialog, and a press inside does not", async () => {
    await desk.open("/overlays");
    await desk.run(DIALOG);
    await desk.until(`document.getElementById("any-probe").open && document.getElementById("any-probe").getAnimations().length === 0`);
    await desk.click("#any-inside");
    assert.equal(await desk.run(`document.getElementById("any-probe").open`), true, "a press inside closed the dialog");
    // A press on the scrim, well clear of the dialog.
    await desk.send("Input.dispatchMouseEvent", { type: "mousePressed", x: 20, y: 20, button: "left", clickCount: 1 });
    await desk.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: 20, y: 20, button: "left", clickCount: 1 });
    await desk.until(`!document.getElementById("any-probe").open`);
    await desk.run(`document.getElementById("any-probe").remove()`);
  });

  /**
   * Presses made by script, which the browser's own closing never acts on, so what happens is the theme's doing alone:
   * one inside the dialog, one on its scrim that an app refuses, and one on its scrim that it lets through.
   */
  const PRESSES = `(async () => {
    const dialog = document.createElement("dialog"); dialog.className = "dialog"; dialog.setAttribute("closedby", "any"); dialog.setAttribute("aria-label", "Probe"); dialog.innerHTML = "<p>Words</p>"; document.body.append(dialog); dialog.showModal();
    const press = (x, y) => { for (const type of ["pointerdown", "click"]) dialog.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y })); };
    const box = dialog.getBoundingClientRect();
    const out = { known: "closedBy" in HTMLDialogElement.prototype };
    press(box.left + 20, box.top + 20);
    out.inside = dialog.open;
    dialog.addEventListener("cancel", (event) => event.preventDefault(), { once: true });
    press(8, 8);
    out.refused = dialog.open;
    // A drag that began on something else and ended on the scrim is no press on the scrim.
    document.body.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }));
    dialog.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, clientX: 8, clientY: 8 }));
    out.dragged = dialog.open;
    press(8, 8);
    out.closed = !dialog.open;
    dialog.remove();
    return JSON.stringify(out);
  })()`;

  test("where the browser does not close such a dialog, the script does: on a press outside, unless an app says no", async () => {
    // This Chrome closes one itself. It is made to say it can't before the page's script asks.
    await desk.open("/overlays", { boot: "delete HTMLDialogElement.prototype.closedBy;" });
    assert.deepEqual(JSON.parse(await desk.run(PRESSES)), { known: false, inside: true, refused: true, dragged: true, closed: true });
  });

  test("where the browser closes such a dialog itself, the script stands aside", async () => {
    await desk.open("/overlays");
    assert.deepEqual(JSON.parse(await desk.run(PRESSES)), { known: true, inside: true, refused: true, dragged: true, closed: false });
  });

  test("a box marked partly chosen is, when the page loads and when one arrives or is marked later", async () => {
    await desk.open("/forms");
    const got = JSON.parse(
      await desk.run(`(async () => {
        const first = document.querySelector("[data-demo-preview] input[data-indeterminate]");
        const out = { atLoad: first.indeterminate };
        const host = document.createElement("div");
        host.innerHTML = '<label class="choice"><input type="checkbox" class="checkbox" id="late-some" data-indeterminate /><span>Late</span></label><input type="checkbox" class="checkbox" id="late-plain" aria-label="Plain" />';
        document.querySelector("[data-page-main]").append(host);
        await new Promise((done) => setTimeout(done, 60));
        out.added = [document.getElementById("late-some").indeterminate, document.getElementById("late-plain").indeterminate];
        document.getElementById("late-plain").setAttribute("data-indeterminate", "");
        document.getElementById("late-some").removeAttribute("data-indeterminate");
        await new Promise((done) => setTimeout(done, 60));
        out.marked = [document.getElementById("late-some").indeterminate, document.getElementById("late-plain").indeterminate];
        host.remove();
        return JSON.stringify(out);
      })()`),
    );
    assert.deepEqual(got, { atLoad: true, added: [true, false], marked: [false, true] });
  });

  test("leave() waits for a leaving animation to end and no longer, and is over at once with nothing to play", async () => {
    await desk.open("/motion");
    const got = JSON.parse(
      await desk.run(`(async () => {
        const { leave } = await import(${JSON.stringify(MODULE)});
        const style = document.createElement("style");
        style.textContent = "@keyframes probe-out { to { opacity: 0 } } @keyframes probe-turn { to { rotate: 360deg } } .probe-leaves[data-leaving] { animation: probe-out 200ms both } .probe-turns { animation: probe-turn 1s linear infinite } .probe-held[data-leaving] { animation: probe-out 200ms both paused }";
        document.head.append(style);
        const make = (name) => { const box = document.createElement("div"); box.className = name; box.textContent = name; document.querySelector("[data-page-main]").append(box); return box; };
        const timed = async (box) => { const from = performance.now(); const value = await leave(box); return { took: performance.now() - from, value, marked: box.hasAttribute("data-leaving"), opacity: getComputedStyle(box).opacity }; };
        const out = { leaves: await timed(make("probe-leaves")), plain: await timed(make("probe-plain")), turns: await timed(make("probe-turns")) };
        // An animation whose clock stands still, as every animation's does in a page nobody is looking at in Safari.
        out.held = await Promise.race([timed(make("probe-held")), new Promise((done) => setTimeout(() => done({ took: Infinity }), 2000))]);
        for (const box of document.querySelectorAll(".probe-leaves, .probe-plain, .probe-turns, .probe-held")) box.remove();
        style.remove();
        return JSON.stringify(out);
      })()`),
    );
    assert.ok(got.leaves.took >= 180 && got.leaves.took < 600, `a 200ms leaving was waited on for ${got.leaves.took.toFixed(0)}ms`);
    assert.deepEqual([got.leaves.marked, got.leaves.opacity, got.leaves.value === undefined || got.leaves.value === null], [true, "0", true]);
    assert.ok(got.plain.took < 50, `with nothing to play it took ${got.plain.took.toFixed(0)}ms`);
    assert.equal(got.plain.marked, true);
    // Something that turns for ever of its own accord never ends: the leaving does not wait on it.
    assert.ok(got.turns.took < 50, `an endless animation held the leaving for ${got.turns.took.toFixed(0)}ms`);
    // And one that never moves is waited on for its own length, not for ever.
    assert.ok(got.held.took >= 200 && got.held.took < 700, `a leaving held still was waited on for ${got.held.took === null || got.held.took === Infinity ? "ever" : got.held.took.toFixed(0) + "ms"}`);
  });

  test("with reduced motion a named leaving is over at once", async () => {
    await desk.send("Emulation.setEmulatedMedia", { media: "", features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    try {
      await desk.open("/motion");
      const took = await desk.run(`(async () => { const { leave } = await import(${JSON.stringify(MODULE)}); const box = document.createElement("div"); box.className = "toast"; box.textContent = "Saved"; document.querySelector("[data-page-main]").append(box); const from = performance.now(); await leave(box); const took = performance.now() - from; box.remove(); return took; })()`);
      assert.ok(took < 50, `it took ${took.toFixed(0)}ms`);
    } finally {
      await desk.send("Emulation.setEmulatedMedia", { media: "", features: [] });
    }
  });
});

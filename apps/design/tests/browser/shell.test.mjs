// What only a browser can show, on the built site. Run with: pnpm run build && pnpm run test:browser
// Needs Chrome. Without one every test here is skipped, and says so.
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { findChrome, launch } from "./drive.mjs";

const skip = findChrome() ? false : "no Chrome on this machine: set CHROME_PATH to run the browser tests";
const visible = (selector) => `[...document.querySelectorAll(${JSON.stringify(selector)})].filter((e) => e.checkVisibility({ visibilityProperty: true }))`;
const filterFor = (text) => `(() => { const field = document.querySelector('[data-filter-input]'); field.focus(); field.value = ${JSON.stringify(text)}; field.dispatchEvent(new Event('input', { bubbles: true })); })()`;

describe("with a mouse and a keyboard", { skip }, () => {
  /** @type {NonNullable<Awaited<ReturnType<typeof launch>>>} */
  let desk;
  before(async () => {
    desk = await launch();
  });
  after(() => desk?.close());

  test("a change of theme starts no transition, and a hover still eases", async () => {
    await desk.open("/elevation");
    await desk.run(`window.__runs = 0; document.addEventListener('transitionrun', () => window.__runs++, true)`);
    // Pressed without a pointer, whose own hover and press would start transitions of their own.
    await desk.run(`document.querySelector('[data-header] [data-set-theme="light"]').click()`);
    // Easing comes back two frames later, which on a busy machine is not a fixed wait.
    await desk.until("!document.documentElement.hasAttribute('data-switching')");
    await desk.sleep(200);
    assert.equal(await desk.run("document.documentElement.dataset.theme"), "light");
    assert.equal(await desk.run("window.__runs"), 0, "something faded behind the rest");
    // Over a link of the sidebar, found where it is: a page added to the list moves every link under it.
    const link = JSON.parse(await desk.run(`JSON.stringify((() => { const r = document.querySelector('[data-sidebar] a[href="/colors"]').getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }; })())`));
    await desk.send("Input.dispatchMouseEvent", { type: "mouseMoved", ...link });
    await desk.until("window.__runs > 0");
    await desk.run("localStorage.clear()");
  });

  test("the sidebar marks the page arrived at, forward and back", async () => {
    await desk.open("/colors");
    const marked = `[...document.querySelectorAll('[data-sidebar] [aria-current=page]')].map((a) => a.textContent.trim()).join()`;
    await desk.run("window.__same = true");
    await desk.click('[data-sidebar] a[href="/roles"]');
    await desk.until("document.querySelector('h1').textContent.trim() === 'Roles'");
    assert.equal(await desk.run("window.__same"), true, "the page was reloaded, so this proves nothing");
    assert.equal(await desk.run(marked), "Roles");
    // And the page arrived at has had its start: one tab stop for its rows.
    assert.equal(await desk.run(`document.querySelectorAll('[data-rove] [data-copy][tabindex="0"]').length`), 1);
    await desk.run("history.back()");
    await desk.until("document.querySelector('h1').textContent.trim() === 'Colors'");
    assert.equal(await desk.run(marked), "Colors");
  });

  test("a missing address keeps the shell and offers the page it most likely meant", async () => {
    await desk.open("/colour");
    assert.equal(await desk.run("document.querySelector('h1').textContent.trim()"), "This page doesn't exist");
    assert.equal(await desk.run("document.querySelector('[data-not-found] code').textContent"), "/colour");
    const action = () => desk.run("JSON.stringify([...document.querySelectorAll('[data-not-found] a.btn')].map((a) => [a.getAttribute('href'), a.textContent.trim()]))");
    assert.equal(await action(), JSON.stringify([["/colors", "Go to Colors"]]));
    assert.ok(await desk.run("Boolean(document.querySelector('[data-open-search]'))"), "the page has no way to search");
    await desk.open("/zzzzqqq");
    assert.equal(await action(), JSON.stringify([["/", "Go to the overview"]]));
  });

  test("a dead link inside the site lands on the 404 page, which offers the page it most likely meant", async () => {
    await desk.open("/colors");
    await desk.run(`(() => { const a = document.createElement('a'); a.href = '/radus'; a.id = 'dead'; a.textContent = 'Dead link'; document.querySelector('[data-page-main]').prepend(a); })()`);
    await desk.click("#dead");
    await desk.until("document.querySelector('h1')?.textContent.trim() === \"This page doesn't exist\"");
    await desk.until("document.querySelector('[data-not-found-action]')?.getAttribute('href') === '/radius'");
    assert.equal(await desk.run("document.querySelector('[data-not-found] code')?.textContent"), "/radus");
    assert.equal(await desk.run("document.querySelector('[data-not-found-action]').textContent.trim()"), "Go to Radius");
  });

  test("a group of rows or shades that arrows move through is a grid, with each copy button in a cell of a row", async () => {
    for (const route of ["/colors", "/roles", "/radius", "/spacing", "/overlays"]) {
      await desk.open(route);
      const found = JSON.parse(
        await desk.run(`JSON.stringify((() => {
          const items = [...document.querySelectorAll('[data-page-main] [data-rove] [data-copy]')];
          const wrong = items.filter((item) => {
            const cell = item.parentElement;
            const row = cell?.parentElement;
            const grid = row?.closest('[role=grid]');
            const name = grid && document.getElementById(grid.getAttribute('aria-labelledby') ?? '');
            return cell?.getAttribute('role') !== 'gridcell' || row?.getAttribute('role') !== 'row' || !name?.textContent.trim();
          }).map((item) => item.id || item.textContent.trim().slice(0, 30));
          // A grid owns rows and a row owns cells, and nothing else a screen reader is shown.
          const strays = [...document.querySelectorAll('[role=grid] > :not([role=row], [aria-hidden=true]), [role=row] > :not([role=gridcell])')].length;
          return { items: items.length, wrong, strays };
        })())`),
      );
      assert.ok(found.items > 0, `${route} has no rows to move through`);
      assert.deepEqual(found.wrong, [], `${route}: these copy buttons are not in a grid's cell`);
      assert.equal(found.strays, 0, `${route}: a grid or a row holds something that is not its own`);
    }
    // Chrome makes the same of them: cells, and in each cell a button that is still a button.
    await desk.open("/radius");
    await desk.send("Accessibility.enable");
    const { nodes } = await desk.send("Accessibility.getFullAXTree");
    const roles = nodes.map((node) => node.role?.value);
    const rows = await desk.run("document.querySelectorAll('[data-page-main] [data-rove] [data-copy]').length");
    assert.equal(roles.filter((role) => role === "gridcell").length, rows);
    assert.ok(roles.filter((role) => role === "button").length >= rows);
    // Named by its heading's words alone: the heading's link is not part of the name.
    assert.deepEqual(nodes.filter((node) => node.role?.value === "grid").map((node) => node.name?.value), ["Scale"]);
    assert.ok(nodes.filter((node) => node.role?.value === "region").every((node) => !/Link to/.test(node.name?.value ?? "")), "a section's name says Link to");
  });

  test("a code block that fits adds no stop to the Tab order", async () => {
    await desk.open("/start");
    assert.equal(await desk.run("document.querySelectorAll('[data-page-main] :is(pre, [data-scroll])[tabindex]').length"), 0);
  });

  test("a filter leaves whole rows, never a row without its name", async () => {
    await desk.open("/motion");
    await desk.run(filterFor("fast"));
    const rows = await desk.run(`${visible("[data-motion]")}.map((row) => ({ name: row.querySelector('[data-copy]').checkVisibility(), play: row.querySelector('[data-motion-play]').checkVisibility() }))`);
    assert.ok(rows.length >= 1 && rows.length < 9, `${rows.length} rows are left`);
    for (const row of rows) assert.ok(row.name && row.play, "a row is left without its name");
    await desk.open("/typography");
    await desk.run(filterFor("krypton"));
    assert.equal(await desk.run(`${visible("[aria-labelledby=families-name] li")}.length`), 1, "the other families are still on the page");
    // A group of the scale with nothing left is gone with its heading.
    const groups = await desk.run(`${visible("[aria-labelledby=scale-name] h3")}.map((heading) => ({ title: heading.textContent, rows: [...heading.parentElement.querySelectorAll('[data-copy]')].filter((row) => row.checkVisibility()).length }))`);
    assert.ok(groups.length >= 1 && groups.length < 7, `${groups.length} groups are left`);
    for (const group of groups) assert.ok(group.rows > 0, `${group.title} is a heading over nothing`);
  });

  test("after a filter, Tab reaches the first row left", async () => {
    /** Tabs on from the filter, past the toolbar's own controls, to the first row or shade that takes focus. */
    const firstRow = async () => {
      for (let presses = 0; presses < 12; presses++) {
        await desk.key("Tab");
        const at = await desk.run(`document.activeElement.matches('[data-rove] [data-copy]') && ({ id: document.activeElement.id, shown: document.activeElement.checkVisibility(), dimmed: document.activeElement.hasAttribute('data-dimmed'), text: document.activeElement.textContent })`);
        if (at) return at;
      }
      return null;
    };
    await desk.open("/roles");
    await desk.run(filterFor("hover"));
    const role = await firstRow();
    assert.ok(role?.shown, "Tab went on from the filter and found no row");
    assert.match(role.text, /hover/);
    await desk.open("/colors");
    await desk.run(filterFor("700"));
    const shade = await firstRow();
    assert.deepEqual([shade?.id, shade?.dimmed], ["lychee-700", false]);
  });

  test("a shade's focus ring is drawn in the ink that reads on it", async () => {
    await desk.open("/colors");
    await desk.run(filterFor(""));
    await desk.key("ArrowDown");
    await desk.key("End");
    await desk.key("ArrowLeft");
    const ring = await desk.run(`(() => { const s = getComputedStyle(document.activeElement); return { id: document.activeElement.id, style: s.outlineStyle, ring: s.outlineColor, ink: s.color }; })()`);
    assert.match(ring.id, /^[a-z]+-\d+$/);
    assert.notEqual(ring.style, "none");
    assert.equal(ring.ring, ring.ink, `${ring.id} has a ring in the accent, which is under 3:1 on most shades`);
  });

  test("a second press on an open shade closes it", async () => {
    await desk.open("/colors");
    await desk.click("#persimmon-500");
    await desk.until(`document.getElementById('persimmon-500').getAttribute('aria-expanded') === 'true'`);
    await desk.click("#persimmon-500");
    await desk.until(`document.getElementById('persimmon-500').getAttribute('aria-expanded') === 'false'`);
    assert.equal(await desk.run(`document.querySelector('#persimmon [data-shade-panel], [aria-labelledby=persimmon] [data-shade-panel]').hidden`), true);
  });

  test("an open shade doesn't cover its band's name", async () => {
    await desk.open("/colors");
    await desk.click("#lychee-50");
    await desk.until(`document.getElementById('lychee-50').getAttribute('aria-expanded') === 'true'`);
    // The name can't be hit, so it is asked to be for a moment: the top thing at its middle should be the name.
    const top = await desk.run(`(() => { const name = document.getElementById('lychee'); name.style.pointerEvents = 'auto'; const r = name.getBoundingClientRect(); const hit = document.elementFromPoint(r.x + 12, r.y + r.height / 2); name.style.pointerEvents = ''; return hit === name || name.contains(hit); })()`);
    assert.ok(top, "the open shade is drawn over the band's name");
  });

  test("a code block of the guide's copies what the guide wrote, quotes and all, and says so", async () => {
    await desk.open("/start");
    const buttons = await desk.run(`[...document.querySelectorAll('[data-page-main] .prose [data-snippet] [data-copy-text]')].map((button) => button.dataset.copyText)`);
    assert.ok(buttons.length >= 5, `only ${buttons.length} code blocks on Get started`);
    const at = buttons.indexOf('"check": "tsc && bruhs-theme-lint src"');
    assert.ok(at >= 0, "the line for a check script is not there to copy");
    await desk.run(`document.querySelectorAll('[data-page-main] .prose [data-snippet] [data-copy-text]')[${at}].setAttribute('data-test-copy', '')`);
    await desk.click("[data-test-copy]");
    await desk.until(`document.querySelector('[data-test-copy]').hasAttribute('data-copied')`);
    assert.equal(await desk.run("window.__copied.at(-1)"), '"check": "tsc && bruhs-theme-lint src"');
    assert.equal(await desk.run(`document.querySelector('[data-test-copy]').innerText.trim()`), "Copied");
    // A block of three lines is copied with its lines.
    assert.equal(buttons[0], '/* your-app.css */\n@import "tailwindcss";\n@import "@bruhs/theme/styles/index.css";');
    // The code is in one frame: the frame long text gives a block of code is not drawn again inside it.
    const frames = await desk.run(`(() => { const box = document.querySelector('[data-page-main] .prose [data-snippet]'); const pre = box.querySelector('pre'); const s = getComputedStyle(pre); return { ring: s.boxShadow, pad: s.paddingLeft, size: s.fontSize, lead: s.lineHeight, box: getComputedStyle(box).boxShadow }; })()`);
    assert.equal(frames.ring, "none");
    assert.equal(frames.pad, "0px");
    assert.notEqual(frames.box, "none");
    // It is set in the size long text sets code in.
    assert.equal(frames.size, "13px");
    assert.equal(Number.parseFloat(frames.lead).toFixed(1), "20.8");
  });

  test("a browser that won't copy is told so where it can be seen, with the value to select", async () => {
    await desk.open("/roles", { clipboard: "refuse" });
    await desk.click("#canvas");
    const notice = await desk.until(`(() => { const note = ${visible("[data-copy-failed]")}[0]; return note && { text: note.innerText.replace(/\\s+/g, ' ').trim(), onScreen: note.getBoundingClientRect().height > 0 }; })()`);
    assert.match(notice.text, /Copy failed/);
    assert.match(notice.text, /bg-canvas/);
    // The value can be selected, which is the way on.
    assert.equal(await desk.run(`getComputedStyle(document.querySelector('[data-copy-failed] [data-copy-value]')).userSelect`), "all");
    // A text too long to show is not shown: the note leads to its address.
    await desk.open("/agents", { clipboard: "refuse" });
    await desk.click('[data-page-main] [data-copy-url="/llms.txt"]');
    await desk.until(`${visible("[data-copy-failed]")}.length === 1`);
    assert.match(await desk.run(`document.querySelector('[data-copy-failed]').innerText`), /Copy failed/);
    assert.equal(await desk.run(`${visible("[data-copy-failed] a[data-copy-open]")}.map((link) => link.getAttribute('href')).join()`), "/llms.txt");
  });

  test("a copy from an address is handed to the clipboard inside the press, before the text has arrived", async () => {
    // Safari refuses a write that waits for a fetch. A clipboard item that holds the promise is written at once.
    await desk.open("/agents");
    await desk.run(`window.__wrote = null; const write = navigator.clipboard.write; navigator.clipboard.write = (items) => { window.__wrote = { at: performance.now(), items: items.length }; return write(items); }; window.__pressed = null; document.addEventListener('click', () => { window.__pressed = performance.now(); }, true)`);
    await desk.run(`document.querySelector('[data-page-main] [data-copy-url="/llms.txt"]').click()`);
    const wrote = await desk.until("window.__wrote && { gap: window.__wrote.at - window.__pressed, items: window.__wrote.items }");
    assert.equal(wrote.items, 1);
    assert.ok(wrote.gap < 50, `the write came ${Math.round(wrote.gap)}ms after the press`);
    assert.match(await desk.until("window.__copied[0]"), /^# Bruhs design system guide/);
    await desk.until(`document.querySelector('[data-page-main] [data-copy-url="/llms.txt"]').hasAttribute('data-copied')`);
  });

  test("search says what it copied inside its own dialog, and marks nothing when it finds nothing", async () => {
    await desk.open("/colors");
    await desk.key("k", { meta: true });
    await desk.until("document.querySelector('[data-search-dialog]').open");
    // A token's whole name, so the first row is the token, which Enter copies. A section's would be opened.
    await desk.type("accent-soft-text");
    await desk.until("document.querySelectorAll('[data-search-results] [role=option]').length > 0");
    const input = (name) => `document.querySelector('[data-search-input]').getAttribute(${JSON.stringify(name)})`;
    assert.equal(await desk.run(input("aria-expanded")), "true");
    assert.ok(await desk.run(input("aria-activedescendant")));
    await desk.key("Enter");
    assert.match(await desk.until("document.querySelector('[data-search-dialog] [role=status]').textContent"), /Copied/);
    await desk.until("!document.querySelector('[data-search-dialog]').open");
    await desk.key("k", { meta: true });
    await desk.until("document.querySelector('[data-search-dialog]').open");
    await desk.type("zzzzqq");
    await desk.until("document.querySelectorAll('[data-search-results] [role=option]').length === 0 && document.querySelector('[data-search-status]').textContent");
    assert.equal(await desk.run(input("aria-expanded")), "false");
    assert.equal(await desk.run(input("aria-activedescendant")), null);
    await desk.key("Escape");
  });

  test("Command K opens search with focus in its field and closes it again, and the search has forgotten the last time", async () => {
    await desk.open("/colors");
    await desk.key("k", { meta: true });
    await desk.until("document.querySelector('[data-search-dialog]').open");
    assert.equal(await desk.run("document.activeElement === document.querySelector('[data-search-input]')"), true);
    await desk.type("tone");
    await desk.until("document.querySelectorAll('[data-search-results] [role=option]').length > 0");
    await desk.key("k", { meta: true });
    await desk.until("!document.querySelector('[data-search-dialog]').open");
    await desk.key("k", { ctrl: true });
    await desk.until("document.querySelector('[data-search-dialog]').open");
    await desk.until("document.querySelector('[data-search-status]').textContent.length > 0");
    assert.deepEqual(JSON.parse(await desk.run("JSON.stringify([document.querySelector('[data-search-input]').value, document.querySelectorAll('[data-search-results] [role=option]').length])")), ["", 0]);
    await desk.key("Escape");
  });

  test("Down and Up move the mark through the results, the field names the marked row, and that row says what Enter does", async () => {
    await desk.open("/colors");
    await desk.key("k", { meta: true });
    await desk.until("document.querySelector('[data-search-dialog]').open");
    await desk.type("motion");
    await desk.until("document.querySelectorAll('[data-search-results] [role=option]').length > 2");
    const ROWS = `JSON.stringify((() => { const rows = [...document.querySelectorAll('[data-search-results] [role=option]')]; const at = rows.findIndex((row) => row.getAttribute("aria-selected") === "true"); return { at, marked: rows.filter((row) => row.getAttribute("aria-selected") === "true").length, names: document.querySelector('[data-search-input]').getAttribute("aria-activedescendant") === rows[at]?.id, side: rows[at]?.querySelector("[data-side]").textContent ?? "", others: rows.filter((row, i) => i !== at && /^(Copy |.*Open$)/.test(row.querySelector("[data-side]").textContent)).length, focus: document.activeElement === document.querySelector('[data-search-input]'), enter: document.querySelector("[data-search-enter]").textContent }; })())`;
    await desk.until(`JSON.parse(${ROWS}).names`);
    let got = JSON.parse(await desk.run(ROWS));
    assert.deepEqual([got.at, got.marked, got.names, got.focus], [0, 1, true, true]);
    assert.match(got.side, /^Copy |Open$/, "the marked row does not say what Enter does");
    assert.equal(got.others, 0, "a row that is not marked says what Enter does");
    await desk.key("ArrowDown");
    await desk.key("ArrowDown");
    got = JSON.parse(await desk.run(ROWS));
    assert.deepEqual([got.at, got.marked, got.names, got.focus], [2, 1, true, true]);
    assert.match(got.side, /^Copy |Open$/);
    assert.equal(got.others, 0);
    assert.equal(got.enter, got.side.startsWith("Copy ") ? "Copy" : "Open");
    await desk.key("ArrowUp");
    assert.equal(JSON.parse(await desk.run(ROWS)).at, 1);
    await desk.key("Escape");
  });

  test("the pointer moving over a result marks it, and Command Enter on a token opens its page", async () => {
    await desk.open("/colors");
    await desk.key("k", { meta: true });
    await desk.until("document.querySelector('[data-search-dialog]').open");
    await desk.type("accent-soft");
    await desk.until("document.querySelectorAll('[data-search-results] [role=option]').length > 1");
    const at = JSON.parse(await desk.run("JSON.stringify((() => { const r = document.querySelectorAll('[data-search-results] [role=option]')[1].getBoundingClientRect(); return { x: Math.round(r.left + 80), y: Math.round(r.top + r.height / 2) }; })())"));
    await desk.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: at.x - 5, y: at.y - 2 });
    await desk.send("Input.dispatchMouseEvent", { type: "mouseMoved", ...at });
    await desk.until("document.querySelectorAll('[data-search-results] [role=option]')[1].getAttribute('aria-selected') === 'true'");
    assert.match(await desk.run("document.querySelectorAll('[data-search-results] [role=option]')[1].querySelector('[data-side]').textContent"), /^Copy |Open$/);
    // Back to the token, which Enter would copy. With Command it opens the page the token is on.
    await desk.key("ArrowUp");
    await desk.run("window.__copied.length = 0");
    await desk.key("Enter", { meta: true });
    await desk.until("!document.querySelector('[data-search-dialog]').open && location.pathname === '/roles'");
    assert.equal(await desk.run("window.__copied.length"), 0, "Command Enter copied");
  });

  test("a section is found by its page and its own name together, and a group says how many it holds", async () => {
    await desk.open("/colors");
    await desk.key("k", { meta: true });
    await desk.until("document.querySelector('[data-search-dialog]').open");
    await desk.type("motion rules");
    const found = await desk.until(`(() => { const rows = [...document.querySelectorAll('[data-search-results] [role=option]')].map((row) => row.innerText.replace(/\\s+/g, ' ').trim()); return rows.length && rows; })()`);
    assert.match(found[0], /Rules.*Motion/);
    await desk.run(`(() => { const field = document.querySelector('[data-search-input]'); field.value = 'rules'; field.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    // Thirteen sections are called Rules. Six show, and the heading says there are more.
    const heading = await desk.until(`[...document.querySelectorAll('[data-search-results] > p')].map((p) => p.textContent.replace(/\\s+/g, ' ').trim()).find((text) => text.startsWith('Sections'))`);
    assert.match(heading, /6 of 1[0-9]/);
    await desk.key("Escape");
  });

  test("F on a page with no formats leaves the chosen format alone", async () => {
    await desk.open("/buttons", { storage: { "bruhs-format": "hex" } });
    await desk.key("f");
    await desk.key("F", { shift: true });
    assert.equal(await desk.run("localStorage.getItem('bruhs-format')"), "hex");
    await desk.run("localStorage.clear(); sessionStorage.clear()");
  });

  test("a key does nothing behind an open dialog", async () => {
    await desk.open("/colors");
    await desk.key("?");
    await desk.until("document.querySelector('[data-keys-dialog]').open");
    // A press on the dialog's own words takes focus off its controls.
    await desk.run("document.activeElement.blur()");
    await desk.key("]");
    await desk.key("t");
    await desk.sleep(400);
    assert.equal(await desk.run("location.pathname"), "/colors");
    assert.equal(await desk.run("document.documentElement.dataset.theme ?? 'dark'"), "dark");
    assert.equal(await desk.run("document.querySelector('[data-keys-dialog]').open"), true);
    await desk.key("Escape");
  });

  test("arriving at a page again adds no listener", async () => {
    await desk.open("/dither");
    const count = async () => ({ move: await desk.listeners("document", "pointermove"), leave: await desk.listeners("document.documentElement", "mouseleave") });
    const first = await count();
    for (let visit = 0; visit < 3; visit++) {
      await desk.run(`document.querySelector('[data-sidebar] a[href="/bruhs"]').click()`);
      await desk.until("location.pathname === '/bruhs' && document.querySelector('h1').textContent.trim() === 'Logo'");
      await desk.sleep(300);
      await desk.run(`document.querySelector('[data-sidebar] a[href="/dither"]').click()`);
      await desk.until("location.pathname === '/dither' && document.querySelector('h1').textContent.trim() === 'Dither'");
      await desk.sleep(300);
    }
    assert.deepEqual(await count(), first);
    // And the page still draws.
    assert.ok(await desk.until(`(() => { const c = document.querySelector('[data-dither-bruh]'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let lit = 0; for (let i = 3; i < d.length; i += 4000) if (d[i]) lit++; return lit; })()`));
  });

  test("the page's state is set before its fonts have arrived", async () => {
    // On a first visit the router's page-load event waits for the window's load, and so for every font.
    await desk.send("Network.setCacheDisabled", { cacheDisabled: true });
    await desk.send("Network.emulateNetworkConditions", { offline: false, latency: 300, downloadThroughput: 40_000, uploadThroughput: 40_000 });
    try {
      await desk.send("Page.navigate", { url: "about:blank" });
      await desk.sleep(200);
      await desk.send("Page.addScriptToEvaluateOnNewDocument", { source: "try { localStorage.setItem('bruhs-theme', 'light'); localStorage.setItem('bruhs-format', 'hex'); } catch {}" });
      desk.send("Page.navigate", { url: `${desk.origin}/colors` });
      const early = await desk.until(`document.documentElement.hasAttribute('data-ready') && document.querySelector('[data-header] [data-set-theme="light"]') && ({ state: document.readyState, light: document.querySelector('[data-header] [data-set-theme="light"]').getAttribute('aria-pressed'), hex: document.querySelector('[data-toolbar] [data-set-format="hex"]')?.getAttribute('aria-pressed'), stops: document.querySelectorAll('[data-rove] [data-copy][tabindex="0"]').length })`, { timeout: 60_000 });
      assert.notEqual(early.state, "complete", "the page had finished loading, so this proves nothing: slow the network further");
      assert.equal(early.light, "true", "the theme switch showed Dark while the page was light");
      assert.equal(early.hex, "true");
      assert.equal(early.stops, 1);
    } finally {
      await desk.send("Network.emulateNetworkConditions", { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
      await desk.send("Network.setCacheDisabled", { cacheDisabled: false });
    }
    await desk.open("/colors");
    await desk.run("localStorage.clear(); sessionStorage.clear()");
  });

  test("the bar at the foot names the theme the page opened in", async () => {
    // The theme is said by an event when the page starts. The bar's script loads after the one that says it.
    await desk.open("/colors", { storage: { "bruhs-theme": "light" } });
    assert.equal(await desk.run("document.documentElement.dataset.theme"), "light");
    assert.equal(await desk.until(`document.querySelector('[data-bar-theme]').textContent.trim()`), "Light");
    // And still after the router brings another page in.
    await desk.click('[data-sidebar] a[href="/roles"]');
    await desk.until("location.pathname === '/roles'");
    assert.equal(await desk.run(`document.querySelector('[data-bar-theme]').textContent.trim()`), "Light");
    await desk.run("localStorage.clear(); sessionStorage.clear()");
  });

  test("with script off, nothing that needs it is on show", async () => {
    await desk.open("/colors", { script: false });
    const shown = await desk.run(`${visible("[data-header] [data-open-search], [data-toolbar] [data-filter-input], [data-toolbar] kbd, [data-toolbar] svg")}.length`);
    assert.equal(shown, 0, "a control that does nothing without script is on show");
    assert.equal(await desk.run("document.documentElement.dataset.theme ?? 'dark'"), "dark");
  });

  test("the Logo page's code can be scrolled from the keyboard", async () => {
    await desk.open("/bruhs");
    await desk.run(`[...document.querySelectorAll('[data-page-main] button')].find((button) => button.textContent.trim() === 'Code').click()`);
    const box = await desk.until(`(() => { const pre = document.querySelector('[data-page-main] pre'); const box = pre?.closest('[tabindex]'); return box && { tab: box.tabIndex, name: box.getAttribute('aria-label'), scrolls: box.scrollHeight > box.clientHeight }; })()`);
    assert.deepEqual(box, { tab: 0, name: "Code", scrolls: true });
  });

  test("no page throws", async () => {
    assert.deepEqual(desk.logs, []);
  });
});

describe("on a phone", { skip }, () => {
  /** @type {NonNullable<Awaited<ReturnType<typeof launch>>>} */
  let phone;
  const size = { width: 390, height: 844, touch: true };
  before(async () => {
    phone = await launch();
  });
  after(() => phone?.close());

  test("on the Script page, a row's link to where a thing is shown is reached through 44px, and reaches no other row's", async () => {
    await phone.open("/script", size);
    await phone.run("document.fonts.ready");
    // A press 22px over and under the middle of each link still lands on it, though its words are 14px tall.
    const got = JSON.parse(await phone.run(`JSON.stringify([...document.querySelectorAll("[data-script-row] a.link")].map((link) => { link.scrollIntoView({ block: "center" }); const r = link.getBoundingClientRect(); const x = r.left + r.width / 2; const y = r.top + r.height / 2; return [link.textContent, [-21.9, 0, 21.9].map((by) => document.elementFromPoint(x, y + by) === link)]; }))`));
    assert.equal(got.length, 10);
    for (const [name, lands] of got) assert.deepEqual(lands, [true, true, true], `${name}: a press beside its words misses it`);
    // And the page is no wider for it.
    assert.deepEqual(JSON.parse(await phone.run("JSON.stringify([document.documentElement.scrollWidth, document.documentElement.clientWidth])")), [390, 390]);
  });

  test("opening the pages leaves the address and the history alone", async () => {
    await phone.open("/colors", size);
    const before = await phone.run("history.length");
    await phone.click("[data-open-pages]", { touch: true });
    await phone.until("document.querySelector('[data-pages-sheet]').open");
    assert.equal(await phone.run("location.hash"), "");
    assert.equal(await phone.run("history.length"), before, "the sheet cost a press of Back");
    await phone.key("Escape");
  });

  test("the sheet's second tab holds the page's sections and its plain text", async () => {
    await phone.open("/colors", size);
    await phone.click("[data-open-pages]", { touch: true });
    // The sheet rises into place, and a tap aimed at it on the way up would miss.
    await phone.until("document.querySelector('[data-pages-sheet]').open && document.querySelector('[data-pages-sheet]').getAnimations().length === 0");
    await phone.click('[data-sheet-tab="sections"]', { touch: true });
    const panel = await phone.run(`(() => { const p = document.querySelector('[data-sheet-panel="sections"]'); return { shown: !p.hidden, copy: Boolean(p.querySelector('[data-copy-url="/colors.md"]')), link: Boolean(p.querySelector('a[href="/colors.md"]')) }; })()`);
    assert.deepEqual(panel, { shown: true, copy: true, link: true });
    await phone.key("Escape");
    // A page with one section still has the tab, for its plain text.
    await phone.open("/writing", size);
    assert.equal(await phone.run(`Boolean(document.querySelector('[data-sheet-panel="sections"] [data-copy-url="/writing.md"]'))`), true);
  });

  test("when the page's script fails to load, the dock still leads to every page", async () => {
    await phone.open("/colors", { ...size, block: ["*/_astro/*.js"] });
    assert.equal(await phone.run("document.documentElement.hasAttribute('data-ready')"), false, "the script loaded, so this proves nothing");
    assert.notEqual(await phone.run("getComputedStyle(document.getElementById('pages')).display"), "none", "the list the dock leads to is hidden");
    assert.equal(await phone.run("document.querySelectorAll('#pages a').length"), 30);
    await phone.click("[data-open-pages]", { touch: true });
    assert.equal(await phone.run("location.hash"), "#pages");
  });

  test("with script off, the dock is its one working part and leads to every page", async () => {
    await phone.open("/start", { ...size, script: false });
    assert.equal(await phone.run(`${visible("[data-dock-pill] > *")}.length`), 1);
    assert.notEqual(await phone.run("getComputedStyle(document.getElementById('pages')).display"), "none");
  });

  test("a wide table takes focus and a name, and gives them back when it fits", async () => {
    await phone.open("/colors", size);
    const box = await phone.until(`(() => { const b = document.querySelector('[data-page-main] [data-scroll-focus]'); return b && { tab: b.tabIndex, role: b.getAttribute('role'), name: b.getAttribute('aria-label') }; })()`);
    assert.deepEqual(box, { tab: 0, role: "group", name: "Table" });
    await phone.send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
    await phone.until("document.querySelectorAll('[data-page-main] [data-scroll-focus]').length === 0");
    assert.equal(await phone.run("document.querySelectorAll('[data-page-main] [data-scroll][tabindex]').length"), 0);
  });

  test("no page throws", async () => {
    assert.deepEqual(phone.logs.filter((line) => !line.includes("ERR_BLOCKED_BY_CLIENT")), []);
  });
});

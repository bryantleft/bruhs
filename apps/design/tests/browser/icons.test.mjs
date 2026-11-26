// The Icons page in a browser: what it fetches and when, what a filter leaves, what a tile copies at each size and in
// each format, the keys, a phone, and forced colors. Run with: pnpm run build && pnpm run test:browser
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, describe, test } from "node:test";
import { drawingOf } from "../../../../packages/ui/src/lib/icons/table.mjs";
import { findChrome, launch } from "./drive.mjs";
import { decode } from "./png.mjs";

const skip = findChrome() ? false : "no Chrome on this machine: set CHROME_PATH to run the browser tests";
const table = (name) => JSON.parse(readFileSync(new URL(`../../../../packages/ui/src/lib/icons/${name}.json`, import.meta.url), "utf8"));
const phosphor = table("phosphor");
const core = table("core");
const tables = { phosphor, bruhs: table("bruhs") };
/** An icon as the page copies it in SVG: what the theme draws at that size, sized, in the text's color. */
const svgOf = (name, size) => {
  const drawing = drawingOf(tables, name, size);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${drawing.box} ${drawing.box}" width="${size}" height="${size}" fill="currentColor">${drawing.paths.map((d) => `<path d="${d}"/>`).join("")}</svg>`;
};

const fetchedTables = `performance.getEntriesByType('resource').map((entry) => new URL(entry.name).pathname).filter((path) => path.startsWith('/icons/'))`;
const shown = `[...document.querySelectorAll('[data-page-main] [data-icon]')].filter((tile) => tile.offsetParent !== null)`;

/** A picture of the element an expression gives, at 4x. A capture is cut by the page's own coordinates, scrolled or not. */
async function pictureIn(desk, expression) {
  const box = JSON.parse(await desk.run(`(() => { const r = (${expression}).getBoundingClientRect(); return JSON.stringify({ x: r.left + scrollX, y: r.top + scrollY, width: r.width, height: r.height }); })()`));
  const { data } = await desk.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { ...box, scale: 4 } });
  return decode(Buffer.from(data, "base64"));
}
/** How many of a picture's pixels are near a color. */
const near = (picture, [r, g, b]) => {
  let count = 0;
  for (let i = 0; i < picture.data.length; i += picture.channels) if (Math.abs(picture.data[i] - r) + Math.abs(picture.data[i + 1] - g) + Math.abs(picture.data[i + 2] - b) < 60) count += 1;
  return count;
};
/** A computed color's three numbers. A color the browser gives in another space is drawn first, and read back as RGB. */
const rgb = (color) => color.match(/\d+(?:\.\d+)?/g).slice(0, 3).map(Number);

describe("the Icons page, in a browser", { skip }, () => {
  /** @type {NonNullable<Awaited<ReturnType<typeof launch>>>} */
  let desk;
  before(async () => {
    desk = await launch();
  });
  after(() => desk?.close());

  /** Opens the page fresh, with nothing remembered from the test before. */
  async function open(options = {}) {
    await desk.open("/icons", options);
    await desk.run("localStorage.clear(); sessionStorage.clear()");
    await desk.open("/icons", options);
  }
  const type = async (text) => {
    await desk.run(`document.querySelector('[data-filter-input]').focus()`);
    await desk.type(text);
  };
  const loaded = () => desk.until(`document.querySelector('[data-icons-all]').dataset.loaded !== undefined`);

  test("shows the core icons, the faces and the fruits at once and fetches nothing for them", async () => {
    await open();
    assert.equal(await desk.run(`${shown}.length`), 63);
    assert.deepEqual(await desk.run(fetchedTables), []);
    // Each is drawn: its picture has a size and a drawing to mask it.
    const drawn = await desk.run(`${shown}.map((tile) => { const picture = tile.querySelector('[data-draw]'); const style = getComputedStyle(picture); return [picture.getBoundingClientRect().width, style.maskImage.startsWith('url("data:image/svg+xml')]; })`);
    for (const [width, masked] of drawn) assert.deepEqual([width, masked], [16, true]);
  });

  test("the first thing typed into the filter fetches the rest, once, and the count says how many there are", async () => {
    await open();
    await type("a");
    await loaded();
    assert.deepEqual(await desk.run(fetchedTables), ["/icons/phosphor.json"]);
    await desk.type("rrow");
    assert.deepEqual(await desk.run(fetchedTables), ["/icons/phosphor.json"]);
    const names = await desk.run(`${shown}.map((tile) => tile.dataset.icon)`);
    // A core icon is also found by the Mac's name for it: the clock is clock.arrow.circlepath there.
    const coreArrows = Object.keys(core).filter((name) => name.includes("arrow") || core[name].includes("arrow"));
    const all = [...new Set([...Object.keys(phosphor).filter((name) => name.includes("arrow")), ...coreArrows])];
    assert.equal(await desk.run(`document.querySelector('[data-filter-count]').textContent`), `${names.length} of 1528`);
    assert.deepEqual([...names].sort(), [...all].sort(), "the filter left other icons than the ones named for arrows");
    // The core ones come first, in their own section, and no icon is there twice.
    assert.deepEqual(names.slice(0, coreArrows.length), coreArrows);
    assert.equal(new Set(names).size, names.length);
  });

  test("the button shows them all, and takes the prompt away", async () => {
    await open();
    await desk.click("[data-icons-load]");
    await loaded();
    // Phosphor's 1,512 names, and the sixteen that are Bruhs' alone.
    assert.equal(await desk.run(`${shown}.length`), 1528);
    assert.equal(await desk.run(`document.querySelector('[data-icons-prompt]').hidden`), true);
    assert.equal(await desk.run(`document.querySelectorAll('[data-icons-all] [data-icon]').length`), 1465);
    // A fetched tile is the same markup as one the page was built with, bar the symbol only a core icon has.
    const [fetched, built] = await desk.run(`['icon-acorn', 'icon-copy'].map((id) => { const tile = document.getElementById(id); return [tile.className, tile.children.length, tile.querySelector('[data-icon-name]').textContent]; })`);
    assert.equal(fetched[0], built[0]);
    assert.deepEqual([fetched[1], fetched[2], built[1], built[2]], [3, "acorn", 4, "copy"]);
  });

  test("building all the tiles and narrowing them is quick", async () => {
    await open();
    await desk.click("[data-icons-load]");
    await loaded();
    const building = await desk.run(`performance.getEntriesByName('icons:tiles')[0].duration`);
    assert.ok(building < 1500, `the tiles took ${Math.round(building)}ms to build`);
    // One key with every tile on the page: the filter looks at all 1,528.
    const narrowing = await desk.run(`(() => { const field = document.querySelector('[data-filter-input]'); field.value = 'arrow'; const from = performance.now(); field.dispatchEvent(new Event('input', { bubbles: true })); document.body.offsetHeight; return performance.now() - from; })()`);
    assert.ok(narrowing < 600, `one key took ${Math.round(narrowing)}ms to apply`);
  });

  test("a tile copies its class, and what else it copies is the drawing on the screen", async () => {
    await open();
    await desk.click("#icon-copy");
    assert.equal(await desk.until("window.__copied.at(-1)"), "icon-copy");
    await desk.click('[data-set-format="html"]');
    await desk.click("#icon-copy");
    assert.equal(await desk.until("window.__copied.length === 2 && window.__copied.at(-1)"), '<span class="icon-copy"></span>');
    await desk.click('[data-set-format="svg"]');
    await desk.click("#icon-copy");
    const svg = await desk.until("window.__copied.length === 3 && window.__copied.at(-1)");
    // The drawing the class draws at 16, whoever drew it.
    assert.equal(svg, svgOf("copy", 16));
    // It is an SVG a browser takes.
    assert.equal(await desk.run(`new DOMParser().parseFromString(window.__copied.at(-1), 'image/svg+xml').querySelector('parsererror') === null`), true);
    await desk.click('[data-set-format="path"]');
    await desk.click("#icon-copy");
    assert.equal(await desk.until("window.__copied.length === 4 && window.__copied.at(-1)"), drawingOf(tables, "copy", 16).paths.join(" "));
    await desk.click('[data-set-format="swift"]');
    await desk.click("#icon-copy");
    assert.equal(await desk.until("window.__copied.length === 5 && window.__copied.at(-1)"), "square.on.square");
    // None of that needed the table.
    assert.deepEqual(await desk.run(fetchedTables), []);
  });

  test("a larger size draws the regular cut, and a tile then copies that", async () => {
    await open();
    await desk.click('[data-set-icon-size="24"]');
    await desk.until(`document.querySelector('#icon-copy [data-draw]').dataset.draw === '24'`);
    // The core icons' rows of the table are enough for this: the whole table stays unfetched.
    assert.deepEqual(await desk.run(fetchedTables), ["/icons/core.json"]);
    assert.deepEqual(await desk.run(`[...document.querySelectorAll('[data-set-icon-size]')].map((button) => button.getAttribute('aria-pressed'))`), ["false", "false", "true"]);
    assert.equal(await desk.run(`document.querySelector('#icon-copy [data-draw]').getBoundingClientRect().width`), 24);
    await desk.click("#icon-copy");
    assert.equal(await desk.until("window.__copied.at(-1)"), "icon-copy/24");
    await desk.click('[data-set-format="svg"]');
    await desk.click("#icon-copy");
    assert.equal(await desk.until("window.__copied.length === 2 && window.__copied.at(-1)"), svgOf("copy", 24));
    // The size is remembered, and the page comes back in it.
    await desk.open("/icons");
    await desk.until(`document.querySelector('#icon-copy [data-draw]').dataset.draw === '24'`);
    assert.equal(await desk.run(`document.querySelector('[data-set-icon-size="24"]').getAttribute('aria-pressed')`), "true");
    // Back at 16, the bold cut is back.
    await desk.click('[data-set-icon-size="16"]');
    await desk.until(`document.querySelector('#icon-copy [data-draw]').dataset.draw === '16'`);
    await desk.click('[data-set-format="path"]');
    await desk.click("#icon-copy");
    assert.equal(await desk.until("window.__copied.at(-1)"), drawingOf(tables, "copy", 16).paths.join(" "));
    await desk.run("localStorage.clear()");
  });

  test("a drawing of Bruhs' own is drawn at every size, on a grid of that size, and copied as drawn", async () => {
    await open();
    assert.equal(drawingOf(tables, "check", 24).box, 24, "check has no drawing of Bruhs' own at 24, so this proves nothing");
    const mask = `getComputedStyle(document.querySelector('#icon-check [data-draw]')).maskImage`;
    assert.match(await desk.run(mask), /viewBox='0 0 16 16'/);
    for (const size of [20, 24]) {
      await desk.click(`[data-set-icon-size="${size}"]`);
      await desk.until(`document.querySelector('#icon-check [data-draw]').dataset.draw === '${size}'`);
      assert.match(await desk.run(mask), new RegExp(`viewBox='0 0 ${size} ${size}'`), `at ${size} the page draws another drawing`);
    }
    await desk.click('[data-set-format="svg"]');
    await desk.click("#icon-check");
    assert.equal(await desk.until("window.__copied.at(-1)"), svgOf("check", 24));
    await desk.run("localStorage.clear()");
  });

  test("a face and a fruit are drawn at every size from drawings of their own, and copy as their class", async () => {
    await open();
    const mask = (name) => `getComputedStyle(document.querySelector('#icon-${name} [data-draw]')).maskImage`;
    for (const name of ["bruh-dead", "durian"]) assert.match(await desk.run(mask(name)), /viewBox='0 0 16 16'/, name);
    await desk.click('[data-set-icon-size="24"]');
    await desk.until(`document.querySelector('#icon-durian [data-draw]').dataset.draw === '24'`);
    for (const name of ["bruh-dead", "durian"]) assert.match(await desk.run(mask(name)), /viewBox='0 0 24 24'/, name);
    await desk.click("#icon-bruh-dead");
    assert.equal(await desk.until("window.__copied.at(-1)"), "icon-bruh-dead/24");
    await desk.click('[data-set-format="svg"]');
    await desk.click("#icon-durian");
    assert.equal(await desk.until("window.__copied.length === 2 && window.__copied.at(-1)"), svgOf("durian", 24));
    // With the Mac's name chosen, an icon that has none copies as its class.
    await desk.click('[data-set-format="swift"]');
    await desk.click("#icon-durian");
    assert.equal(await desk.until("window.__copied.length === 3 && window.__copied.at(-1)"), "icon-durian/24");
    // The page's own file holds them. Phosphor's table has neither.
    assert.deepEqual(await desk.run(fetchedTables), ["/icons/core.json"]);
    await desk.run("localStorage.clear()");
  });

  test("the filter finds the faces by the Bruh's name, and a fruit by its own", async () => {
    await open();
    await type("bruh");
    await loaded();
    assert.deepEqual(await desk.run(`${shown}.map((tile) => tile.dataset.icon)`), ["bruh", "bruh-happy", "bruh-sad", "bruh-surprised", "bruh-wink", "bruh-asleep", "bruh-dead"]);
    await desk.run(`(() => { const field = document.querySelector('[data-filter-input]'); field.value = ''; field.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    await type("mangosteen");
    await desk.until(`${shown}.length === 1`);
    assert.deepEqual(await desk.run(`${shown}.map((tile) => tile.dataset.icon)`), ["mangosteen"]);
  });

  test("a face at work in an empty state is drawn at the size it is given", async () => {
    await open();
    const face = `document.querySelector('#faces-and-fruits').closest('section').querySelector('[data-demo-preview] .icon-bruh-asleep\\\\/24')`;
    const box = await desk.run(`(() => { const r = ${face}.getBoundingClientRect(); return [r.width, r.height, getComputedStyle(${face}).maskImage.includes("viewBox='0 0 24 24'")]; })()`);
    assert.deepEqual(box, [40, 40, true]);
  });

  test("on the Colors page each fruit is drawn beside its color's name, in that color", async () => {
    await desk.open("/colors");
    for (const name of ["lychee", "longan"]) {
      const fruit = `document.querySelector('#${name} [class^="icon-${name}"]')`;
      // The largest drawing, in a box as large as the name's own type.
      const [width, height, masked, ink, heading, type] = await desk.run(`(() => { const style = getComputedStyle(${fruit}); const box = ${fruit}.getBoundingClientRect(); const name = getComputedStyle(document.querySelector('#${name}')); return [box.width, box.height, style.maskImage.includes("viewBox='0 0 24 24'"), style.backgroundColor, name.color, parseFloat(name.fontSize)]; })()`);
      assert.ok(masked, name);
      assert.ok(Math.abs(width - type) < 0.5 && Math.abs(height - width) < 0.01, `${name}'s fruit is ${width} by ${height} beside a name set at ${type}px`);
      // The color itself, the 700 shade, where the name beside it is in the darkest.
      const shade = await desk.run(`(() => { const probe = document.createElement('span'); probe.style.color = 'var(--color-${name}-700)'; document.body.append(probe); const color = getComputedStyle(probe).color; probe.remove(); return color; })()`);
      assert.equal(ink, shade, `${name}'s fruit is not in its color`);
      assert.notEqual(ink, heading);
    }
    // The picture is drawn, in ink: some of its box is the heading's color.
    const picture = await pictureIn(desk, `document.querySelector('#lychee [class^="icon-lychee"]')`);
    const ink = rgb(await desk.run(`(() => { const canvas = document.createElement('canvas'); const context = canvas.getContext('2d'); context.fillStyle = getComputedStyle(document.querySelector('#lychee [class^="icon-lychee"]')).backgroundColor; context.fillRect(0, 0, 1, 1); return 'rgb(' + [...context.getImageData(0, 0, 1, 1).data].slice(0, 3).join(', ') + ')'; })()`));
    assert.ok(near(picture, ink) > 200, "the lychee is not drawn in its color");
  });

  test("search finds a face, draws it from the page's own file, and Enter copies its class", async () => {
    await desk.open("/colors");
    await desk.run("localStorage.clear()");
    await desk.key("k", { meta: true });
    await desk.until(`document.querySelector('[data-search-dialog]')?.open`);
    await desk.type("bruh-wink");
    const row = `[...document.querySelectorAll('[data-search-results] [role="option"]')].find((option) => option.textContent.includes('bruh-wink'))`;
    await desk.until(row);
    await desk.until(`getComputedStyle(${row}.querySelector('[data-draw]')).maskImage.startsWith('url("data:image/svg+xml')`);
    assert.match(await desk.run(`getComputedStyle(${row}.querySelector('[data-draw]')).maskImage`), /viewBox='0 0 16 16'/);
    assert.deepEqual(await desk.run(fetchedTables), ["/icons/core.json"]);
    await desk.key("Enter");
    assert.equal(await desk.until("window.__copied.at(-1)"), "icon-bruh-wink");
  });

  test("an icon outside the core list copies at the chosen size too, and has no symbol to copy", async () => {
    await open();
    await desk.click('[data-set-icon-size="20"]');
    await desk.click("[data-icons-load]");
    await loaded();
    await desk.until(`document.querySelector('#icon-acorn [data-draw]').dataset.draw === '20'`);
    await desk.click('[data-set-format="path"]');
    await desk.click("#icon-acorn");
    assert.equal(await desk.until("window.__copied.at(-1)"), phosphor.acorn[1][0]);
    // With the Mac's name chosen, an icon that has none copies as its class.
    await desk.click('[data-set-format="swift"]');
    await desk.click("#icon-acorn");
    assert.equal(await desk.until("window.__copied.length === 2 && window.__copied.at(-1)"), "icon-acorn/20");
    await desk.run("localStorage.clear()");
  });

  test("arrows move through the grid, and Enter copies", async () => {
    await open();
    await desk.run(`document.getElementById('icon-archive').focus()`);
    await desk.key("ArrowRight");
    assert.equal(await desk.run("document.activeElement.id"), "icon-arrow-down");
    await desk.key("ArrowDown");
    const below = await desk.run(`(() => { const from = document.getElementById('icon-arrow-down').getBoundingClientRect(); const to = document.activeElement.getBoundingClientRect(); return [document.activeElement.dataset.icon !== 'arrow-down', Math.abs(to.left - from.left) < 2, to.top > from.top]; })()`);
    assert.deepEqual(below, [true, true, true]);
    await desk.key("Home");
    assert.equal(await desk.run("document.activeElement.id"), "icon-archive");
    await desk.key("Enter");
    assert.equal(await desk.until("window.__copied.at(-1)"), "icon-archive");
    // The bar at the foot says what the focused tile copies, read from the tile at the moment focus arrives.
    assert.equal(await desk.run(`document.querySelector('[data-bar-copy]').textContent`), "icon-archive");
    // One tab stop for each group on show: the core list, the faces and the fruits.
    assert.deepEqual(await desk.run(`[...document.querySelectorAll('[data-page-main] [data-rove]')].filter((group) => !group.hidden).map((group) => group.querySelectorAll('[data-icon][tabindex="0"]').length)`), [1, 1, 1]);
  });

  test("an icon's address opens the page on it, fetching the rest when it is not a core one", async () => {
    const inSight = `(() => { const box = document.activeElement.getBoundingClientRect(); return box.top >= 0 && box.bottom <= innerHeight; })()`;
    // Each arrival is from another page: an address that differs only after its # loads nothing, and is the last case.
    await desk.open("/colors");
    await desk.open("/icons#icon-magnifying-glass");
    assert.equal(await desk.until("document.activeElement?.id"), "icon-magnifying-glass");
    assert.deepEqual(await desk.run(fetchedTables), []);
    // From another page, to an icon the page was not built with.
    await desk.open("/colors");
    await desk.open("/icons#icon-acorn");
    await loaded();
    assert.equal(await desk.until("document.activeElement?.id === 'icon-acorn' && document.activeElement.id"), "icon-acorn");
    assert.equal(await desk.run(inSight), true, "the icon is focused out of sight");
    // And from the page itself: a link to another icon moves there. The last icon is the furthest away.
    const last = Object.keys(phosphor).at(-1);
    await desk.run(`location.hash = '#icon-${last}'`);
    assert.equal(await desk.until(`document.activeElement?.id === 'icon-${last}' && document.activeElement.id`), `icon-${last}`);
    assert.equal(await desk.run(inSight), true, "the icon is focused out of sight");
  });

  test("search finds a core icon, draws it, and Enter copies its class", async () => {
    await desk.open("/colors");
    await desk.run("localStorage.clear()");
    await desk.key("k", { meta: true });
    await desk.until(`document.querySelector('[data-search-dialog]')?.open`);
    await desk.type("magnifying");
    const row = `[...document.querySelectorAll('[data-search-results] [role="option"]')].find((option) => option.textContent.includes('magnifying-glass'))`;
    await desk.until(row);
    // The row starts with the icon itself, once its drawing has arrived.
    await desk.until(`getComputedStyle(${row}.querySelector('[data-draw]')).maskImage.startsWith('url("data:image/svg+xml')`);
    // The drawing the class draws: Bruhs' own, on its 16 grid.
    assert.match(await desk.run(`getComputedStyle(${row}.querySelector('[data-draw]')).maskImage`), /viewBox='0 0 16 16'/);
    assert.deepEqual(await desk.run(fetchedTables), ["/icons/core.json"]);
    assert.equal(await desk.run(`${row}.getAttribute('aria-selected')`), "true");
    await desk.key("Enter");
    assert.equal(await desk.until("window.__copied.at(-1)"), "icon-magnifying-glass");
  });

  test("in search, an icon's picture sits on the middle of its row", async () => {
    await desk.open("/colors");
    await desk.key("k", { meta: true });
    await desk.until(`document.querySelector('[data-search-dialog]')?.open`);
    await desk.type("magnifying");
    const row = `[...document.querySelectorAll('[data-search-results] [role="option"]')].find((option) => option.textContent.includes('magnifying-glass'))`;
    await desk.until(row);
    await desk.until(`getComputedStyle(${row}.querySelector('[data-draw]')).maskImage.startsWith('url("data:image/svg+xml')`);
    const off = await desk.run(`(() => { const option = ${row}; const picture = option.querySelector('[data-draw]').getBoundingClientRect(); const name = option.children[1].getBoundingClientRect(); return (picture.top + picture.bottom) / 2 - (name.top + name.bottom) / 2; })()`);
    assert.ok(Math.abs(off) <= 1, `the picture is ${off}px off the middle of the words beside it`);
  });

  test("in search, an icon whose drawing has not come shows nothing where it will be, not a block of ink", async () => {
    await desk.open("/colors", { block: ["*/icons/core.json"] });
    await desk.key("k", { meta: true });
    await desk.until(`document.querySelector('[data-search-dialog]')?.open`);
    await desk.type("magnifying");
    const row = `[...document.querySelectorAll('[data-search-results] [role="option"]')].find((option) => option.textContent.includes('magnifying-glass'))`;
    await desk.until(row);
    await desk.sleep(400);
    const place = `${row}.querySelector('[data-draw]')`;
    const [width, ink] = await desk.run(`[(${place}).getBoundingClientRect().width, getComputedStyle(${place}).color]`);
    // It keeps its room, so the row does not move when the drawing does come.
    assert.equal(width, 16);
    const picture = await pictureIn(desk, place);
    const painted = near(picture, rgb(await desk.run(`(() => { const probe = document.createElement('canvas').getContext('2d'); probe.fillStyle = ${JSON.stringify(ink)}; probe.fillRect(0, 0, 1, 1); return 'rgb(' + [...probe.getImageData(0, 0, 1, 1).data].slice(0, 3).join(', ') + ')'; })()`)));
    assert.ok(painted < picture.width * picture.height * 0.02, `${painted} of ${picture.width * picture.height} pixels are inked with no drawing to show`);
  });

  test("the size control works in a browser that refuses to store anything", async () => {
    const { identifier } = await desk.send("Page.addScriptToEvaluateOnNewDocument", { source: `Object.defineProperty(window, "localStorage", { configurable: true, get() { throw new DOMException("refused", "SecurityError"); } });` });
    try {
      await desk.open("/icons");
      assert.equal(await desk.run(`(() => { try { return typeof localStorage; } catch { return "refused"; } })()`), "refused");
      await desk.click('[data-set-icon-size="24"]');
      await desk.until(`document.querySelector('#icon-copy [data-draw]').dataset.draw === '24'`);
      assert.deepEqual(await desk.run(`[...document.querySelectorAll('[data-set-icon-size]')].map((button) => button.getAttribute('aria-pressed'))`), ["false", "false", "true"]);
      await desk.click('[data-set-icon-size="16"]');
      await desk.until(`document.querySelector('#icon-copy [data-draw]').dataset.draw === '16'`);
    } finally {
      await desk.send("Page.removeScriptToEvaluateOnNewDocument", { identifier });
    }
  });

  test("a size that can't be fetched leaves the control on the size that is drawn, and says so beside it", async () => {
    await desk.open("/icons", { block: ["*/icons/core.json"] });
    await desk.run("localStorage.clear()");
    await desk.open("/icons", { block: ["*/icons/core.json"] });
    await desk.click('[data-set-icon-size="24"]');
    await desk.until(`document.querySelector('[data-icon-size-failed]')?.hidden === false`);
    assert.deepEqual(await desk.run(`[...document.querySelectorAll('[data-set-icon-size]')].map((button) => button.getAttribute('aria-pressed'))`), ["true", "false", "false"]);
    assert.equal(await desk.run(`document.querySelector('#icon-copy [data-draw]').dataset.draw`), "16");
    assert.equal(await desk.run(`document.querySelector('[data-icon-size-failed]').getAttribute('role')`), "alert");
    // The choice that failed is not remembered: the page would come back promising it.
    assert.equal(await desk.run(`localStorage.getItem('bruhs-icon-size')`), null);
    // And it is in sight, beside the control that was pressed.
    const gap = await desk.run(`(() => { const said = document.querySelector('[data-icon-size-failed]').getBoundingClientRect(); const control = document.querySelector('[data-icon-sizes]').getBoundingClientRect(); return [said.width > 0, said.top >= 0 && said.bottom <= innerHeight, Math.abs(said.top - control.top) < 80]; })()`);
    assert.deepEqual(gap, [true, true, true]);
  });

  test("a tile out of sight keeps the room it takes once drawn, so the page does not shrink as it is read", async () => {
    await open();
    await desk.click("[data-icons-load]");
    await loaded();
    // Two tiles whose names fit one line: the first is scrolled to, so it is drawn, and the last is far below, undrawn.
    const [drawn, waiting] = await desk.run(`(async () => { const tiles = [...document.querySelectorAll('[data-icons-all] [data-icon]')].filter((tile) => tile.dataset.icon.length < 9); const first = tiles[0]; const last = tiles.at(-1); first.scrollIntoView({ block: 'center' }); await new Promise((frame) => requestAnimationFrame(() => requestAnimationFrame(frame))); return [first.getBoundingClientRect().height, last.getBoundingClientRect().height]; })()`);
    assert.ok(Math.abs(drawn - waiting) <= 1, `a drawn tile is ${drawn}px tall and one out of sight ${waiting}px`);
  });

  test("Enter on the button that shows them all leaves the keyboard on the first of them, and says how many came", async () => {
    await open();
    await desk.run(`document.querySelector('[data-icons-load]').focus()`);
    await desk.key("Enter");
    await loaded();
    const first = Object.keys(phosphor).find((name) => !(name in core));
    assert.equal(await desk.until("document.activeElement?.dataset?.icon"), first);
    assert.match(await desk.run(`document.getElementById('copy-status').textContent`), /1,465/);
  });

  test("a size utility on an icon wins, in either order, and an icon in a narrow row keeps its size", async () => {
    await open();
    const widths = await desk.run(`(() => {
      const host = document.createElement('div');
      host.innerHTML = '<span class="icon-copy size-6"></span><span class="size-6 icon-copy/20"></span><div style="display:flex;width:40px"><span class="icon-copy"></span><span style="white-space:nowrap">a label far too long for its row</span></div><span class="icon-copy hidden"></span>';
      document.body.append(host);
      const out = [...host.querySelectorAll('[class*="icon-"]')].map((icon) => icon.getBoundingClientRect().width);
      host.remove();
      return out;
    })()`);
    assert.deepEqual(widths, [24, 24, 16, 0]);
  });

  test("on a phone every tile is large enough to press, and the page does not scroll sideways", async () => {
    await desk.open("/icons", { width: 390, height: 844, touch: true });
    await desk.click("[data-icons-load]", { touch: true });
    await loaded();
    const [small, wide] = await desk.run(`[${shown}.filter((tile) => { const box = tile.getBoundingClientRect(); return box.width < 44 || box.height < 44; }).length, document.documentElement.scrollWidth - document.documentElement.clientWidth]`);
    assert.equal(small, 0);
    assert.equal(wide, 0);
    // The size control is there to press, and the formats are in the dock.
    const control = await desk.run(`(() => { const box = document.querySelector('[data-set-icon-size="20"]').getBoundingClientRect(); return [box.width >= 44, box.height >= 44]; })()`);
    assert.deepEqual(control, [true, true]);
  });
});

describe("an icon in forced colors", { skip }, () => {
  /** @type {NonNullable<Awaited<ReturnType<typeof launch>>>} */
  let desk;
  before(async () => {
    // Chrome paints forced colors only when started with the flag: the emulated media feature matches and paints nothing.
    desk = await launch({ args: ["--force-high-contrast"] });
  });
  after(() => desk?.close());

  const pictureOf = (selector) => pictureIn(desk, `document.querySelector(${JSON.stringify(selector)})`);

  test("is still drawn, in the color the system gives the text around it", async () => {
    await desk.open("/icons");
    assert.equal(await desk.run("matchMedia('(forced-colors: active)').matches"), true, "this Chrome is not forcing colors, so this proves nothing");
    // A class icon inside a button, and an icon the page draws from the table.
    for (const [selector, parent] of [["[data-demo-preview] .btn-outline .icon-copy", "[data-demo-preview] .btn-outline"], ["#icon-copy [data-draw]", "#icon-copy"]]) {
      // The color the system forces on the control's words, and the page behind it.
      const [text, ground] = await desk.run(`[getComputedStyle(document.querySelector(${JSON.stringify(parent)})).color, getComputedStyle(document.body).backgroundColor]`);
      const picture = await pictureOf(selector);
      const ink = near(picture, rgb(text));
      assert.ok(ink > picture.width * picture.height * 0.08, `${selector} has ${ink} pixels of the text's color ${text} out of ${picture.width * picture.height}`);
      assert.notDeepEqual(rgb(text), rgb(ground), "the text is the color of the page, so this proves nothing");
    }
  });

  test("with a color class of its own, takes the color forced on the text around it", async () => {
    await desk.open("/icons");
    // The check in the page's first demo is written icon-check text-status-normal: the color is on the icon itself.
    const selector = "[data-demo-preview] .icon-check.text-status-normal";
    const [fill, text, ground] = await desk.run(`(() => { const icon = document.querySelector(${JSON.stringify(selector)}); return [getComputedStyle(icon).backgroundColor, getComputedStyle(icon.parentElement).color, getComputedStyle(document.body).backgroundColor]; })()`);
    assert.deepEqual(rgb(fill), rgb(text), `the icon is filled with ${fill}, and the system gave the text around it ${text}`);
    assert.notDeepEqual(rgb(text), rgb(ground), "the text is the color of the page, so this proves nothing");
    const picture = await pictureOf(selector);
    const ink = near(picture, rgb(text));
    assert.ok(ink > picture.width * picture.height * 0.04, `the check has ${ink} pixels of the text's color ${text} out of ${picture.width * picture.height}`);
  });
});

// What the site knows of icons: what one copies as, and how a drawn icon is read back. Plain JavaScript, so
// `astro check` leaves it alone.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { dataUrl, drawingOf, svgOf } from "../../../packages/ui/src/lib/icons/table.mjs";
import { pageAt } from "../src/site/pages.ts";
import { coreWords, drawnIcons, FACE_ICONS, FRUIT_ICONS, ICON_SIZES, iconClass, iconCopies, iconSvg, phosphorNote, readMask } from "../src/site/icons.ts";

const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
const tables = { phosphor: read("../../../packages/ui/src/lib/icons/phosphor.json"), bruhs: read("../../../packages/ui/src/lib/icons/bruhs.json"), core: read("../../../packages/ui/src/lib/icons/core.json") };

test("an icon comes in three sizes, and 16 is the class alone", () => {
  assert.deepEqual(ICON_SIZES, [16, 20, 24]);
  assert.equal(iconClass("copy", 16), "icon-copy");
  assert.equal(iconClass("copy", 20), "icon-copy/20");
  assert.equal(iconClass("magnifying-glass", 24), "icon-magnifying-glass/24");
  assert.equal(iconClass("copy"), "icon-copy");
});

test("an icon copies as its class, its markup, an SVG, its path data and its symbol", () => {
  // Whatever drawing it is handed: here Phosphor's regular cut, which copy had before Bruhs drew its own.
  const drawing = { box: 256, paths: tables.phosphor.copy[1] };
  assert.deepEqual(iconCopies("copy", 20, drawing, "square.on.square"), {
    class: "icon-copy/20",
    html: '<span class="icon-copy/20"></span>',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="20" height="20" fill="currentColor"><path d="${tables.phosphor.copy[1][0]}"/></svg>`,
    path: tables.phosphor.copy[1][0],
    swift: "square.on.square",
  });
});

test("an icon with no symbol copies no symbol, and one not drawn yet copies its class and markup", () => {
  assert.deepEqual(Object.keys(iconCopies("acorn", 16, drawingOf(tables, "acorn"))), ["class", "html", "svg", "path"]);
  assert.deepEqual(iconCopies("acorn", 24, undefined), { class: "icon-acorn/24", html: '<span class="icon-acorn/24"></span>' });
});

test("an SVG to paste is sized, filled with the text's color, and holds every path", () => {
  const svg = iconSvg({ box: 16, paths: ["M1 1h2", "M3 3h2"] }, 16);
  assert.equal(svg, '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="16" height="16" fill="currentColor"><path d="M1 1h2"/><path d="M3 3h2"/></svg>');
});

test("several paths copy as one piece of path data", () => {
  const [name, cuts] = Object.entries(tables.phosphor).find(([, [, , fill]]) => fill.length > 1);
  const copies = iconCopies(`${name}-fill`, 16, drawingOf(tables, name, 16, true));
  assert.equal(copies.path, cuts[2].join(" "));
});

test("a drawn mask is read back as the drawing it was made from", () => {
  for (const name of ["copy", "x", "link-simple"]) {
    for (const size of ICON_SIZES) {
      const drawing = drawingOf(tables, name, size);
      // As the theme writes it into a stylesheet or a style attribute.
      assert.deepEqual(readMask(dataUrl(svgOf(drawing))), drawing, `${name} at ${size}`);
    }
  }
  // As a browser hands a computed mask-image back: the same address, with what the theme left alone now encoded.
  const drawing = { box: 16, paths: ["M1 1h14v14H1z", "M4 4h8"] };
  const computed = `url("data:image/svg+xml,${encodeURIComponent(svgOf(drawing).replace(/"/g, "'"))}")`;
  assert.deepEqual(readMask(computed), drawing);
  // Nothing drawn, or something that is no icon of ours.
  for (const other of ["none", "", "url(x.svg)", 'url("data:image/png;base64,AAAA")']) assert.equal(readMask(other), undefined, other);
});

test("the drawn icons are the ones named, each as the theme draws it at each size", () => {
  const core = drawnIcons(tables, Object.keys(tables.core));
  assert.deepEqual(Object.keys(core), Object.keys(tables.core));
  for (const name of Object.keys(tables.core)) for (const size of ICON_SIZES) assert.deepEqual(core[name][size], drawingOf(tables, name, size), `${name} at ${size}`);
  assert.ok(JSON.stringify(core).length < 110_000, `${JSON.stringify(core).length} bytes`);
});

test("a drawing of Bruhs' own is what is drawn, at each size it has, and Phosphor's at the rest", () => {
  const mixed = { phosphor: tables.phosphor, bruhs: { copy: { 16: ["M1 1h2"], 24: ["M2 2h4"] } } };
  const { copy, acorn } = drawnIcons(mixed, ["copy", "acorn"]);
  assert.deepEqual(copy[16], { box: 16, paths: ["M1 1h2"] });
  assert.deepEqual(copy[20], { box: 256, paths: tables.phosphor.copy[1] });
  assert.deepEqual(copy[24], { box: 24, paths: ["M2 2h4"] });
  assert.deepEqual(acorn[16], { box: 256, paths: tables.phosphor.acorn[0] });
  assert.throws(() => drawnIcons(mixed, ["no-such-icon"]), /no-such-icon/);
});

test("the faces and the fruits are every icon that is Bruhs' alone, the fruits in the palette's order", () => {
  const alone = Object.keys(tables.bruhs).filter((name) => !(name in tables.core));
  assert.deepEqual([...FACE_ICONS, ...FRUIT_ICONS].toSorted(), alone.toSorted());
  assert.equal(FACE_ICONS[0], "bruh");
  assert.ok(FACE_ICONS.every((name) => name === "bruh" || name.startsWith("bruh-")));
  // The order the Colors page shows its nine scales in: each fruit is one of them.
  assert.deepEqual(FRUIT_ICONS, pageAt("/colors").sections.flatMap((section) => section.children.map((child) => child.id)));
  assert.equal(FRUIT_ICONS.length, 9);
  // None is one of Phosphor's names, so none has a cut of Phosphor's behind it.
  for (const name of alone) assert.ok(!(name in tables.phosphor), name);
});

test("an icon says when Phosphor draws it, and at which sizes", () => {
  const own = { check: { 16: ["M0 0"], 20: ["M0 0"], 24: ["M0 0"], "fill-16": ["M0 0"] }, gear: { 16: ["M0 0"] }, key: { 16: ["M0 0"], 24: ["M0 0"] } };
  // Bruhs' own at every size: nothing to say.
  assert.equal(phosphorNote(own, "check"), undefined);
  assert.equal(phosphorNote(own, "acorn"), "Phosphor's drawing");
  assert.equal(phosphorNote(own, "gear"), "Phosphor's at 20 and 24");
  assert.equal(phosphorNote(own, "key"), "Phosphor's at 20");
  // A name every object answers to is no drawing.
  assert.equal(phosphorNote(own, "constructor"), "Phosphor's drawing");
  // As the theme stands, every core icon is Bruhs' own at every size.
  for (const name of Object.keys(tables.core)) assert.equal(phosphorNote(tables.bruhs, name), undefined, name);
});

test("the Core section's words say whose the drawings are, whether all are Bruhs' own or only some", () => {
  assert.equal(coreWords(47, 47), "All 47 are Bruhs' own drawings, in one 1.5px stroke at 16, 20 and 24, with their straight edges on the pixel grid.");
  // One handed back to Phosphor: the count, the same words about Bruhs' own, and where to look for the other.
  assert.equal(coreWords(47, 46), "46 of the 47 are Bruhs' own drawings, in one 1.5px stroke at 16, 20 and 24, with their straight edges on the pixel grid. The other says on its tile that it is Phosphor's.");
  assert.equal(coreWords(47, 40), "40 of the 47 are Bruhs' own drawings, in one 1.5px stroke at 16, 20 and 24, with their straight edges on the pixel grid. The others say on their tiles that they are Phosphor's.");
});

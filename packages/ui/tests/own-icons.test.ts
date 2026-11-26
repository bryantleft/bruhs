import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";
import { CORE, FILL, LEFT_TO_PHOSPHOR } from "../scripts/icons/core.ts";
import { FACES } from "../scripts/icons/faces.ts";
import { FRUITS } from "../scripts/icons/fruits.ts";
import { type Draw, pathOf, pen, type Size } from "../scripts/icons/pen.ts";
import { emitOwnIcons } from "../scripts/lib/emit-own-icons.ts";
import { loadTables } from "../src/lib/icons/load.mjs";
import { dataUrl, drawingOf, fillNamesOf, svgOf } from "../src/lib/icons/table.mjs";
import { compile } from "./compile.ts";
import { apart, areaOf, inked, outline, winding } from "./raster.ts";

const SIZES: readonly Size[] = [16, 20, 24];
const tables = loadTables();
const written: Record<string, Record<string, string[]>> = JSON.parse(readFileSync(new URL("../src/lib/icons/bruhs.json", import.meta.url), "utf8"));

/** Every drawing there is, at every size it is drawn at: a core icon, and a fill cut under its name with -fill. */
const all = (): [name: string, size: Size, d: string][] => {
  const each = (set: Record<string, Draw>, suffix: string) =>
    Object.entries(set).flatMap(([name, draw]) => SIZES.filter((size) => size === 16 || !LEFT_TO_PHOSPHOR[name]?.includes(size)).map((size): [string, Size, string] => [`${name}${suffix}`, size, pathOf(draw, size)]));
  return [...each(CORE, ""), ...each(FILL, "-fill"), ...each(FACES, ""), ...each(FRUITS, "")];
};

/** The twelve the trial drew, under the names the core list has for them. */
const TRIAL = ["check", "x", "caret-down", "arrow-right", "magnifying-glass", "copy", "link-simple", "file-text", "trash", "gear", "warning", "lock"];

describe("the pen", () => {
  test("puts a place on the nearest half pixel at the size it draws", () => {
    // Scaled plainly, line 3 of the 16 grid is 3.75 at 20, between pixels, where a standard screen draws grey.
    assert.equal(pen(16).c(3), 3);
    assert.equal(pen(20).c(3), 4);
    assert.equal(pen(24).c(2.5), 4);
    assert.equal(pen(24).c(3), 4.5);
    for (const size of SIZES) for (let n = 0; n <= 16; n += 0.25) assert.equal((pen(size).c(n) * 2) % 1, 0, `${n} at ${size}`);
  });

  test("keeps the stroke at 1.5px whatever the size, with both its edges on the grid", () => {
    for (const size of SIZES) {
      const p = pen(size);
      assert.equal(p.w, 1.5);
      for (const n of [1, 2.5, 6, 13]) {
        assert.equal(((p.l(n) - 0.75) * 2) % 1, 0);
        assert.equal(((p.r(n) + 0.75) * 2) % 1, 0);
      }
      // A stroke down the middle: its two edges are on the grid, and it is within half a pixel of the true middle.
      assert.equal(((p.axis - 0.75) * 2) % 1, 0, `the axis at ${size} is ${p.axis}`);
      assert.ok(Math.abs(p.axis - 8.25 * (size / 16)) <= 0.25);
      // And a part set a distance either side of it lands on the grid too.
      for (const n of [2, 3.25, 5.75]) assert.equal(((p.axis - p.o(n)) * 2) % 1, 0, `${n} from the axis at ${size}`);
    }
  });

  test("leaves a length alone when asked: a radius is not a place", () => {
    assert.equal(pen(20).u(3), 3.75);
  });
});

describe("Bruhs' own drawings", () => {
  test("are made of lines and arcs alone, so anything that fills a path draws them", () => {
    for (const [name, size, d] of all()) {
      assert.match(d, /^[MLAZ0-9 .e-]+$/, `${name} at ${size}`);
      assert.doesNotThrow(() => outline(d), `${name} at ${size}`);
    }
  });

  test("keep every level and upright edge that shows on the pixel grid, at every size", () => {
    const off: string[] = [];
    for (const [name, size, d] of all()) {
      const { runs, lines } = outline(d);
      for (const [[x1, y1], [x2, y2]] of lines) {
        const level = Math.abs(y1 - y2) < 1e-6;
        const upright = Math.abs(x1 - x2) < 1e-6;
        // A slant has no pixel edge to sit on, and an edge shorter than a pixel is a corner's own cut.
        if (level === upright || Math.hypot(x2 - x1, y2 - y1) < 1) continue;
        const [mx, my] = [(x1 + x2) / 2, (y1 + y2) / 2];
        // It shows when there is ink on one side of it and none on the other.
        const [a, b] = level ? [winding(runs, mx, my - 0.03), winding(runs, mx, my + 0.03)] : [winding(runs, mx - 0.03, my), winding(runs, mx + 0.03, my)];
        if ((a !== 0) === (b !== 0)) continue;
        const fixed = level ? y1 : x1;
        if (Math.abs(fixed * 2 - Math.round(fixed * 2)) > 1e-3) off.push(`${name} at ${size}: a${level ? " level" : "n upright"} edge at ${fixed}`);
      }
    }
    assert.deepEqual(off, []);
  });

  test("leave a pixel clear all round", () => {
    for (const [name, size, d] of all()) {
      const ink = inked(d, size, size, 4);
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const edge = x === 0 || y === 0 || x === size - 1 || y === size - 1;
          if (edge) assert.equal(ink.at(x, y), 0, `${name} at ${size} inks the pixel at ${x},${y}`);
        }
      }
    }
  });

  test("have no part wound the wrong way: whatever cuts has ink to cut, and nothing cancels", () => {
    for (const [name, size, d] of all()) {
      const { runs } = outline(d);
      const adds = runs.filter((run) => areaOf(run) > 0);
      for (const cut of runs.filter((run) => areaOf(run) < 0)) {
        // A cut's own middle is inside something that adds, or it is a part drawn backwards that will not show.
        const [cx, cy] = [cut.reduce((sum, point) => sum + point[0], 0) / cut.length, cut.reduce((sum, point) => sum + point[1], 0) / cut.length];
        const near = cut.some(([x, y]) => winding(adds, x + (cx - x) * 0.02, y + (cy - y) * 0.02) !== 0);
        assert.ok(near, `${name} at ${size} has a cut with nothing under it`);
      }
      // No place is cut deeper than it was inked: that would be a hole the picture did not ask for.
      const ink = inked(d, size, size, 4);
      const plain = inked(adds.map((run) => `M${run.map(([x, y]) => `${x} ${y}`).join("L")}Z`).join(""), size, size, 4);
      for (let i = 0; i < ink.cover.length; i++) assert.ok(ink.cover[i] <= plain.cover[i] + 1e-6, `${name} at ${size}`);
      assert.ok(ink.cover.reduce((sum, share) => sum + share, 0) > size, `${name} at ${size} has almost no ink`);
    }
  });

  test("are written to bruhs.json, which is what the table's readers take", () => {
    assert.equal(readFileSync(new URL("../src/lib/icons/bruhs.json", import.meta.url), "utf8"), emitOwnIcons());
    for (const [name, size, d] of all()) {
      const [plain, fill] = name.endsWith("-fill") ? [name.slice(0, -5), true] : [name, false];
      assert.deepEqual(written[plain]?.[`${fill ? "fill-" : ""}${size}`], [d], `${name} at ${size}`);
      assert.deepEqual(drawingOf(tables, plain, size, fill), { box: size, paths: [d] });
    }
  });

  test("leave a size to Phosphor only by name, and never 16", () => {
    for (const [name, sizes] of Object.entries(LEFT_TO_PHOSPHOR)) {
      assert.ok(name in CORE, `${name} is no drawing`);
      for (const size of sizes) {
        assert.ok(size === 20 || size === 24);
        assert.equal(written[name]?.[String(size)], undefined);
        assert.equal(drawingOf(tables, name, size)?.box, 256, `${name} at ${size} is not Phosphor's`);
      }
    }
  });
});

describe("the core icons", () => {
  test("the twelve the trial drew are Bruhs' own, under the core list's names", () => {
    for (const name of TRIAL) {
      assert.ok(name in tables.core, `${name} is not a core icon`);
      assert.ok(name in CORE, `${name} has no drawing`);
      assert.equal(drawingOf(tables, name)?.box, 16, `${name} at 16 is not Bruhs' own`);
    }
    // The two names the core list changed after the trial.
    assert.ok(!("link" in CORE) && !("file" in CORE));
  });

  test("every core icon is Bruhs' own at 16, and at 20 and 24 unless that size is left to Phosphor by name", () => {
    assert.deepEqual(Object.keys(CORE).toSorted(), Object.keys(tables.core).toSorted());
    for (const name of Object.keys(tables.core)) {
      for (const size of SIZES) {
        const left = size !== 16 && LEFT_TO_PHOSPHOR[name]?.includes(size);
        assert.equal(drawingOf(tables, name, size)?.box, left ? 256 : size, `${name} at ${size}`);
      }
    }
  });

  test("the eight kinds the disk map tells files by each keep an outline of their own at 14px", () => {
    // The map draws a kind's glyph 14px across, from the 16 drawing, and it is the cue for someone who can't go by
    // color. Two are compared by the share of their inked pixels they do not have in common, on a standard screen's
    // pixels. Phosphor's fill cuts came as close as 0.19, and its bold cuts 0.24.
    const KINDS = ["code", "image", "film-strip", "music-notes", "file-text", "archive", "binary", "question"];
    const ink = KINDS.map((name) => inked(pathOf(CORE[name], 16), 16, 14));
    const pairs = KINDS.flatMap((a, i) => KINDS.slice(i + 1).map((b, j): [number, string] => [apart(ink[i], ink[i + 1 + j]), `${a} and ${b}`]));
    pairs.sort((a, b) => a[0] - b[0]);
    // Bruhs' own are 0.45 apart at their closest. The bar sits a little under that, so a drawing can still be tuned.
    assert.ok(pairs[0][0] >= 0.4, `${pairs[0][1]} are ${pairs[0][0].toFixed(2)} apart`);
  });

  test("the lock has a fill cut, which the disk map's padlock is", () => {
    assert.deepEqual(Object.keys(FILL), ["lock"]);
    for (const size of SIZES) assert.equal(drawingOf(tables, "lock", size, true)?.box, size);
    // Solid: it inks far more of its box than the outline does.
    const share = (d: string) => inked(d, 16).cover.reduce((sum, value) => sum + value, 0) / 256;
    assert.ok(share(pathOf(FILL.lock, 16)) > share(pathOf(CORE.lock, 16)) * 1.4);
  });

  test("a class for one masks with the drawing, on a grid of its own size", () => {
    const css = compile("icon-check icon-check/20 icon-check/24 icon-lock-fill");
    for (const size of SIZES) {
      const drawing = drawingOf(tables, "check", size);
      assert.ok(drawing);
      assert.equal(drawing.box, size);
      assert.ok(css.includes(`mask: ${dataUrl(svgOf(drawing))} center / 100% 100% no-repeat;`), `icon-check at ${size} is not masked with Bruhs' drawing`);
      assert.ok(css.includes(`viewBox='0 0 ${size} ${size}'`));
    }
    assert.ok(css.includes(dataUrl(svgOf({ box: 16, paths: written.lock["fill-16"] }))));
  });
});

describe("the icons no library has", () => {
  const FACE_NAMES = ["bruh", "bruh-happy", "bruh-sad", "bruh-surprised", "bruh-wink", "bruh-asleep", "bruh-dead"];
  const FRUIT_NAMES = ["lychee", "persimmon", "durian", "pandan", "blueberry", "mangosteen", "dragonfruit", "rambutan", "longan"];
  /** How much of its box a drawing inks, from 0 to 1. */
  const share = (d: string, size: Size) => inked(d, size).cover.reduce((sum, value) => sum + value, 0) / (size * size);

  test("are the Bruh's seven faces and the nine fruits, at 16, 20 and 24", () => {
    assert.deepEqual(Object.keys(FACES), FACE_NAMES);
    assert.deepEqual(Object.keys(FRUITS), FRUIT_NAMES);
    for (const name of [...FACE_NAMES, ...FRUIT_NAMES]) {
      for (const size of SIZES) assert.equal(drawingOf(tables, name, size)?.box, size, `${name} at ${size}`);
      // A new name: no drawing of Phosphor's stands behind it, and it is no core icon.
      assert.ok(!(name in tables.phosphor), `${name} is one of Phosphor's names`);
      assert.ok(!(name in tables.core), `${name} is on the core list`);
    }
    // The fruits are the nine the palette is named for.
    const palette = readFileSync(new URL("../src/styles/index.css", import.meta.url), "utf8");
    for (const name of FRUIT_NAMES) assert.match(palette, new RegExp(`--color-${name}-500:`), `${name} is no color of the theme`);
  });

  test("a face is one solid with the face cut out of it, and no two faces are the same", () => {
    for (const size of SIZES) {
      const faces = FACE_NAMES.map((name) => inked(pathOf(FACES[name], size), size));
      const disc = share(pathOf((p) => p.circle(size / 2, size / 2, p.c(7)), size), size);
      for (const [at, name] of FACE_NAMES.entries()) {
        // What is cut from the disc is a face: more than a mark on it, and far from half of it.
        const cut = 1 - share(pathOf(FACES[name], size), size) / disc;
        assert.ok(cut > 0.04 && cut < 0.25, `${name} at ${size} cuts ${cut.toFixed(2)} of its disc`);
        for (let other = at + 1; other < FACE_NAMES.length; other++) {
          // How much ink two faces differ by, in pixels. An eye at 16 is under four of them, and a face that only
          // changed an eye would differ from the plain one by two. Each differs by more than an eye's worth.
          const differ = faces[at].cover.reduce((sum, value, i) => sum + Math.abs(value - faces[other].cover[i]), 0);
          assert.ok(differ >= size * size * 0.015, `${name} and ${FACE_NAMES[other]} differ by ${differ.toFixed(1)} pixels of ink at ${size}`);
        }
      }
    }
  });

  test("a fruit is an outline, in the set's stroke", () => {
    for (const name of FRUIT_NAMES) for (const size of SIZES) assert.ok(share(pathOf(FRUITS[name], size), size) < 0.45, `${name} at ${size} inks ${share(pathOf(FRUITS[name], size), size).toFixed(2)} of its box`);
  });

  test("each is a class like any icon, at each size", () => {
    const css = compile("icon-bruh icon-bruh-dead/24 icon-lychee icon-longan/20");
    for (const [name, size] of [["bruh", 16], ["bruh-dead", 24], ["lychee", 16], ["longan", 20]] as const) {
      const drawing = drawingOf(tables, name, size);
      assert.ok(drawing);
      assert.ok(css.includes(`mask: ${dataUrl(svgOf(drawing))} center / 100% 100% no-repeat;`), `icon-${name} at ${size}`);
    }
  });

  test("none has a fill cut, so its name with -fill is no class", () => {
    // A face is a solid already, and a fruit is an outline. Nothing of Phosphor's stands behind either name.
    assert.deepEqual(fillNamesOf(tables).filter((name) => FACE_NAMES.includes(name) || FRUIT_NAMES.includes(name)), []);
    assert.ok(fillNamesOf(tables).includes("lock") && fillNamesOf(tables).includes("acorn"));
    const css = compile("icon-bruh-fill icon-lychee-fill/24 icon-bruh");
    assert.ok(!css.includes("icon-bruh-fill") && !css.includes("icon-lychee-fill"), "a fill class was written for a name with no fill cut");
    assert.ok(css.includes(".icon-bruh"));
  });

  test("the compiled stylesheet holds all sixteen at the three sizes, beside the core icons", () => {
    const bundle = readFileSync(new URL("../dist/bruhs.css", import.meta.url), "utf8");
    for (const name of [...FACE_NAMES, ...FRUIT_NAMES]) for (const suffix of ["", "\\/20", "\\/24"]) assert.ok(bundle.includes(`.icon-${name}${suffix}{`), `the bundle has no icon-${name}${suffix}`);
    // 47 core icons and these sixteen, each at three sizes. The fill cuts the guide shows compile beside them.
    const classes = [...new Set(bundle.match(/\.icon-[a-z0-9-]+(?:\\\/\d+)?(?=\{)/g))];
    assert.equal(classes.filter((name) => !/-fill(?:\\\/\d+)?$/.test(name)).length, 189);
  });
});

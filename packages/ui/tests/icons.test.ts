import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { emitIcons, phosphorDir } from "../scripts/lib/emit-icons.ts";
import { drawingOf, loadTables, namesOf, svgOf } from "../src/lib/icons/table.mjs";

const file = (name: string) => fileURLToPath(new URL(`../src/lib/icons/${name}`, import.meta.url));
const tables = loadTables();
const { phosphor, core } = tables;

test("the table is what Phosphor 2.1.1 ships", () => {
  // Phosphor's exports don't name its package.json, so the package is found by its folder.
  assert.equal(JSON.parse(readFileSync(`${phosphorDir()}/package.json`, "utf8")).version, "2.1.1");
  assert.equal(readFileSync(file("phosphor.json"), "utf8"), emitIcons(phosphorDir()));
});

test("it holds 1,512 icons, each in three cuts", () => {
  assert.equal(Object.keys(phosphor).length, 1512);
  for (const [name, cuts] of Object.entries(phosphor)) {
    assert.equal(cuts.length, 3, name);
    for (const cut of cuts) assert.ok(cut.length >= 1 && cut.every((d) => /^[Mm][\d\s.,a-zA-Z-]+$/.test(d)), `${name} has a cut that is not path data`);
  }
  assert.deepEqual(Object.keys(phosphor), Object.keys(phosphor).toSorted());
});

test("a drawing with several paths keeps them all", () => {
  // Eight fill cuts are drawn in more than one path.
  assert.equal(Object.values(phosphor).filter(([, , fill]) => fill.length > 1).length, 8);
});

test("no name ends in -fill, so the fill class can't be mistaken for a name", () => {
  assert.deepEqual(Object.keys(phosphor).filter((name) => name.endsWith("-fill") || /\/|\s/.test(name)), []);
});

test("the core list is the design's 47, each in the table, each with a symbol", () => {
  const design: [string, string, string][] = JSON.parse(readFileSync(new URL("../../../docs/superpowers/specs/2026-11-25-fonts-and-icons/core-icons.json", import.meta.url), "utf8"));
  assert.deepEqual(core, Object.fromEntries(design.map(([name, symbol]) => [name, symbol]).toSorted(([a], [b]) => a.localeCompare(b))));
  assert.equal(Object.keys(core).length, 47);
  for (const name of Object.keys(core)) assert.ok(name in phosphor, `${name} is not a Phosphor icon`);
});

test("a drawing is bold at 16 and regular above, and fill when asked", () => {
  assert.deepEqual(drawingOf(tables, "copy"), { box: 256, paths: phosphor.copy[0] });
  assert.deepEqual(drawingOf(tables, "copy", 20), { box: 256, paths: phosphor.copy[1] });
  assert.deepEqual(drawingOf(tables, "copy", 24), { box: 256, paths: phosphor.copy[1] });
  assert.deepEqual(drawingOf(tables, "copy", 16, true), { box: 256, paths: phosphor.copy[2] });
  assert.equal(drawingOf(tables, "no-such-icon"), undefined);
});

test("a Bruhs drawing wins at the sizes it has, and Phosphor keeps the rest", () => {
  const mixed = { ...tables, bruhs: { copy: { "16": ["M1 1h14v14H1z"], "fill-20": ["M2 2h16v16H2z"] }, bruh: { "16": ["M0 0h16v16H0z"] } } };
  assert.deepEqual(drawingOf(mixed, "copy"), { box: 16, paths: ["M1 1h14v14H1z"] });
  assert.deepEqual(drawingOf(mixed, "copy", 20), { box: 256, paths: phosphor.copy[1] });
  assert.deepEqual(drawingOf(mixed, "copy", 20, true), { box: 20, paths: ["M2 2h16v16H2z"] });
  // A name only Bruhs has is an icon at the sizes it was drawn for, and nothing at the others.
  assert.deepEqual(drawingOf(mixed, "bruh"), { box: 16, paths: ["M0 0h16v16H0z"] });
  assert.equal(drawingOf(mixed, "bruh", 24), undefined);
  assert.ok(namesOf(mixed).includes("bruh") && namesOf(mixed).includes("copy"));
});

test("an SVG of a drawing holds every path", () => {
  assert.equal(svgOf({ box: 16, paths: ["M1 1h2", "M3 3h2"] }), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><path d="M1 1h2"/><path d="M3 3h2"/></svg>');
});

test("Phosphor's license ships beside the table", () => {
  assert.match(readFileSync(file("LICENSE-phosphor.txt"), "utf8"), /^MIT License\s+Copyright \(c\) 2023 Phosphor Icons/);
});

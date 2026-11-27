// Holds the Appearance page's specimen (src/components/KitchenSink.astro) to the theme's component classes and to
// the guide's rule for rows. Plain JavaScript, so `astro check` leaves it alone.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const components = read("../../../packages/ui/src/styles/components.css").replace(/\/\*[\s\S]*?\*\//g, "");
const sink = read("../src/components/KitchenSink.astro");
const used = new Set([...sink.matchAll(/\bclass="([^"]*)"/g)].flatMap((match) => match[1].split(/\s+/)));

test("the specimen uses every component class", () => {
  const classes = [...new Set([...components.matchAll(/\.([a-z][a-z0-9-]*)/g)].map((match) => match[1]))];
  assert.ok(classes.length >= 29, `found only ${classes.length} component classes`);
  assert.deepEqual(classes.filter((name) => !used.has(name)), []);
});

test("the specimen keeps tertiary text off rows that can be hovered", () => {
  // packages/ui/AGENTS.md: on a row that can be hovered or selected, use secondary text at most.
  const rows = sink.match(/<button[^>]*class="[^"]*\bmenu-item\b[^"]*"[\s\S]*?<\/button>/g) ?? [];
  assert.ok(rows.length >= 3, "the specimen has no menu");
  for (const row of rows) assert.equal(/\btext-fg-tertiary\b/.test(row), false, row.replace(/\s+/g, " "));
});

test("the specimen keeps its layers to itself, and its corner of toasts is in the flow", () => {
  // A menu, a tooltip and a corner of toasts carry a layer for when they float over a page. Set in the flow of a flex
  // column for show, that layer still applies, and lifted them over the sticky header as they passed under it: a
  // press on the theme switch then landed on a menu's row.
  const root = sink.match(/^<div class="([^"]*)">\s*<p class="text-label-sm text-fg-tertiary">\{label\}<\/p>/m)?.[1].split(/\s+/) ?? [];
  // A layer of its own at zero holds every layer inside it. `isolate` would too, and makes the browser paint the
  // specimen as a group, which shifts a tinted fill by a level.
  assert.ok(root.includes("relative") && root.includes("z-0"), "the specimen does not hold the layers inside it");
  assert.equal(root.includes("isolate"), false);
  const corners = sink.match(/<div class="toaster[^"]*"/g) ?? [];
  assert.equal(corners.length, 1);
  assert.ok(corners[0].match(/class="([^"]*)"/)[1].split(/\s+/).includes("static"), "the specimen's toaster is fixed over the page");
});

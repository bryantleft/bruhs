// Rows derived from the theme's token file. Plain JavaScript, so `astro check` leaves it alone.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { pageAt } from "../src/site/pages.ts";
import { allTokens, brandRows, durationRows, easeRows, fontRows, layerRows, radiusRows, roleRows, scales, typeRows } from "../src/site/tokens.ts";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const file = JSON.parse(read("../../../packages/ui/src/lib/tokens.json"));
const swift = read("../../storage/native/Sources/Pith/Theme/BruhsTokens.swift");
const named = (rows, name) => rows.find((row) => row.name === name);

test("a palette color copies in five formats", () => {
  const shade = named(scales(file).find((scale) => scale.key === "persimmon").shades, "persimmon-500");
  assert.deepEqual(shade.copies, {
    class: "bg-persimmon-500",
    variable: "var(--color-persimmon-500)",
    value: "oklch(0.670 0.151 55.28)",
    hex: "#da7825",
    swift: "BruhsPalette.persimmon500",
  });
  assert.equal(shade.kind, "color");
  assert.equal(shade.step, 500);
});

test("every other kind copies as the table in the plan says", () => {
  assert.deepEqual(named(roleRows(file), "accent-fill").copies, { class: "bg-accent-fill", variable: "var(--role-accent-fill)", swift: "BruhsColor.accentFill" });
  assert.deepEqual(named(roleRows(file), "fg-secondary").copies, { class: "text-fg-secondary", variable: "var(--role-text-secondary)", swift: "BruhsColor.textSecondary" });
  assert.deepEqual(named(roleRows(file), "hairline").copies.class, "border-hairline");
  assert.deepEqual(named(radiusRows(file), "rounded-grape").copies, { class: "rounded-grape", variable: "var(--radius-grape)", value: "0.5rem", swift: "BruhsRadius.grape" });
  assert.deepEqual(named(durationRows(file), "duration-fast").copies, { class: "duration-fast", variable: "var(--duration-fast)", value: "150ms", swift: "BruhsMotion.fast" });
  assert.deepEqual(named(easeRows(file), "ease-standard").copies, { class: "ease-standard", variable: "var(--ease-standard)", value: "cubic-bezier(0.2, 0, 0, 1)" });
  assert.deepEqual(named(fontRows(file), "font-krypton").copies, { class: "font-krypton", variable: "var(--font-krypton)" });
  assert.deepEqual(named(layerRows(file), "z-popover").copies, { class: "z-popover", variable: "var(--z-popover)" });
  assert.deepEqual(named(typeRows(file), "text-body-sm").copies, { class: "text-body-sm" });
});

test("nine scales of eleven shades, in the order the Colors page lists them", () => {
  const listed = pageAt("/colors").sections.flatMap((section) => section.children.map((child) => child.title));
  assert.deepEqual(scales(file).map((scale) => scale.name), listed);
  for (const scale of scales(file)) {
    assert.deepEqual(scale.shades.map((shade) => shade.step), [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950], scale.key);
    assert.match(scale.use, /\.$/, `${scale.key} says what it is for`);
  }
});

test("29 public roles and no internal one, each in a section of the Roles page", () => {
  const rows = roleRows(file);
  assert.equal(rows.length, 29);
  assert.equal(named(rows, "control-raised"), undefined);
  const sections = pageAt("/roles").sections.map((section) => section.title);
  for (const row of rows) assert.ok(sections.includes(row.group), `${row.name} is in ${row.group}`);
  assert.deepEqual(sections.map((title) => rows.filter((row) => row.group === title).length), [7, 3, 3, 7, 4, 3, 2]);
});

test("a role's values read as words", () => {
  const rows = roleRows(file);
  assert.deepEqual([named(rows, "accent").dark, named(rows, "accent").light], ["persimmon-400", "persimmon-700"]);
  assert.deepEqual([named(rows, "accent-soft").dark, named(rows, "accent-soft").light], ["persimmon-500/16", "persimmon-500/14"]);
  assert.equal(named(rows, "surface-floating").dark, "longan-800 + longan-700");
});

test("every swift string names a member of the Swift file", () => {
  const members = (name) => {
    const start = swift.indexOf(`enum ${name} {`);
    assert.ok(start >= 0, name);
    return new Set([...swift.slice(start, swift.indexOf("\n}", start)).matchAll(/static let (\w+)\b/g)].map((match) => match[1]));
  };
  const known = { BruhsPalette: members("BruhsPalette"), BruhsColor: members("BruhsColor"), BruhsRadius: members("BruhsRadius"), BruhsMotion: members("BruhsMotion") };
  let checked = 0;
  for (const row of allTokens(file)) {
    if (!row.copies.swift) continue;
    const [type, member] = row.copies.swift.split(".");
    assert.ok(known[type]?.has(member), `${row.name} copies as ${row.copies.swift}, which the Swift file lacks`);
    checked += 1;
  }
  // 99 shades, 3 mascot colors, 29 roles, 5 radii, 5 durations.
  assert.equal(checked, 141);
});

test("orb has no swift and an easing has none", () => {
  assert.equal("swift" in named(radiusRows(file), "rounded-orb").copies, false);
  for (const row of easeRows(file)) assert.equal("swift" in row.copies, false, row.name);
});

test("a shade knows how it reads as text and what uses it", () => {
  const shade = named(scales(file).find((scale) => scale.key === "persimmon").shades, "persimmon-500");
  assert.equal(shade.onDark.toFixed(1), "6.0");
  assert.equal(shade.onLight.toFixed(1), "2.8");
  assert.equal(shade.light, true);
  assert.deepEqual(shade.usedBy, ["accent-fill", "accent-soft", "selection", "chart-fill"]);
  assert.equal(named(scales(file)[0].shades, "lychee-900").light, false);
});

test("allTokens has one row per token and no doubled name", () => {
  const rows = allTokens(file);
  assert.equal(rows.length, 99 + brandRows(file).length + 29 + 6 + 5 + 4 + 5 + 7 + 21);
  assert.equal(brandRows(file).length, 3);
  assert.equal(new Set(rows.map((row) => row.name)).size, rows.length);
  for (const row of rows) {
    assert.ok(row.copies.class, row.name);
    assert.equal(typeof row.hint, "string", row.name);
  }
});

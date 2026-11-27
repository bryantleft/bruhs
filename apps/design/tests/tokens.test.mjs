// Rows derived from the theme's token file. Plain JavaScript, so `astro check` leaves it alone.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { pageAt } from "../src/site/pages.ts";
import { allTokens, brandRows, durationRows, easeRows, fontRows, layerRows, radiusRows, roleRows, scales, toneRows, typeRows } from "../src/site/tokens.ts";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const file = JSON.parse(read("../../../packages/ui/src/lib/tokens.json"));
const swift = read("../../../packages/swift/Sources/BruhsTheme/BruhsTokens.swift");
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
  // Tones is a section of the page that holds no role: its rows are the tones.
  assert.deepEqual(sections.map((title) => rows.filter((row) => row.group === title).length), [7, 3, 3, 7, 4, 3, 0, 2]);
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
  assert.deepEqual(shade.usedBy, ["accent-fill", "accent-soft", "selection", "chart-fill"]);
});

/** WCAG contrast between two hex colors. */
function ratio(a, b) {
  const luminance = (hex) => {
    const [r, g, b] = [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [lighter, darker] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (lighter + 0.05) / (darker + 0.05);
}

test("a shade's label is drawn in an ink that reads on it", () => {
  // The step number on a shade is small text, so it needs 4.5:1 on all 99.
  const hexOf = (ink) => (ink === "black" ? "#000000" : ink === "white" ? "#ffffff" : file.colors[ink].hex);
  for (const scale of scales(file)) {
    for (const shade of scale.shades) {
      assert.ok([`${scale.key}-950`, `${scale.key}-50`, "black", "white"].includes(shade.ink), `${shade.name} is labelled in ${shade.ink}`);
      const reads = ratio(shade.copies.hex, hexOf(shade.ink));
      assert.ok(reads >= 4.5, `${shade.name} is labelled in ${shade.ink} at ${reads.toFixed(2)}:1`);
    }
  }
});

test("a shade keeps its scale's own ink where that reads, and takes black or white where it can't", () => {
  const ink = (name) => named(scales(file).find((scale) => name.startsWith(scale.key)).shades, name).ink;
  assert.equal(ink("lychee-50"), "lychee-950");
  assert.equal(ink("lychee-900"), "lychee-50");
  // The better of the two ends, not the one a lightness cut-off would pick.
  assert.equal(ink("dragonfruit-500"), "dragonfruit-50");
  assert.equal(ink("durian-700"), "durian-50");
  // In the middle of a scale neither end reaches 4.5:1. Black or white always does.
  assert.equal(ink("lychee-500"), "black");
  assert.equal(ink("persimmon-600"), "black");
  assert.equal(ink("blueberry-600"), "black");
});

test("a scale's lightest shade reads on its four darkest, where the band writes the scale's use", () => {
  // Band.astro keeps that sentence over 700 to 950 and draws it in the scale's 50.
  for (const scale of scales(file)) {
    const lightest = named(scale.shades, `${scale.key}-50`).copies.hex;
    for (const step of [700, 800, 900, 950]) {
      const reads = ratio(named(scale.shades, `${scale.key}-${step}`).copies.hex, lightest);
      assert.ok(reads >= 4.5, `${scale.key}-50 on ${scale.key}-${step} is ${reads.toFixed(2)}:1`);
    }
  }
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

test("the tones are the seven fruits and then the four meanings, each a class to copy", () => {
  const rows = toneRows(file);
  assert.deepEqual(rows.map((row) => row.name), ["tone-lychee", "tone-persimmon", "tone-durian", "tone-pandan", "tone-blueberry", "tone-mangosteen", "tone-dragonfruit", "tone-accent", "tone-normal", "tone-warning", "tone-critical"]);
  assert.deepEqual(named(rows, "tone-pandan"), { name: "tone-pandan", fruit: "pandan", meanings: ["normal"], copies: { class: "tone-pandan" } });
  assert.deepEqual(named(rows, "tone-blueberry"), { name: "tone-blueberry", fruit: "blueberry", meanings: [], copies: { class: "tone-blueberry" } });
  // A meaning is its fruit's tone under another name.
  assert.deepEqual(named(rows, "tone-critical"), { name: "tone-critical", fruit: "lychee", meaning: "critical", copies: { class: "tone-critical" } });
});

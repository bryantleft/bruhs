import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";
import { roleUtility, roleVariable } from "../scripts/lib/roles.ts";
import { readTheme } from "../scripts/lib/theme.ts";
import { semanticColors, type SemanticColor } from "../src/lib/semantic.ts";

const read = (name: string) => readFileSync(new URL(`../src/styles/${name}`, import.meta.url), "utf8");
const strip = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, "");
const components = strip(read("components.css"));
const index = strip(read("index.css"));
const baseLayers = [...index.matchAll(/@layer base \{([\s\S]*?)\n\}/g)].map((m) => m[1]).join("\n");
const roles = Object.keys(semanticColors) as SemanticColor[];

describe("the theme's own styles", () => {
  test("name no palette colour and no white", () => {
    for (const [file, css] of [["components.css", components], ["index.css base layers", baseLayers]] as const) {
      assert.deepEqual(css.match(/var\(--color-[a-z]+-\d+\)/g) ?? [], [], file);
      assert.deepEqual(css.match(/\bwhite\b(?!-space)/g) ?? [], [], file);
    }
  });
  test("use only roles that exist", () => {
    const known = new Set(roles.map(roleVariable));
    for (const used of new Set(`${components}\n${baseLayers}`.match(/--role-[\w-]+/g))) assert.ok(known.has(used), `${used} is not a role`);
  });
  test("use every internal role", () => {
    for (const role of roles.filter((r) => "internal" in semanticColors[r])) assert.ok(components.includes(roleVariable(role)), `${role} is unused`);
  });
  test("import the roles and leave color-scheme to them", () => {
    assert.ok(index.includes('@import "./roles.css";'));
    assert.equal(baseLayers.includes("color-scheme"), false);
  });
  test("keep --surface-ring a percentage an app can override", () => {
    assert.ok(components.includes("color-mix(in oklab, var(--role-ring) var(--surface-ring), transparent)"));
    assert.ok(components.includes("--surface-ring: var(--ring-5);"));
  });
  test("give the dialog backdrop a literal to fall back on", () => {
    const fallback = components.match(/var\(--role-scrim, oklch\(([\d.]+) ([\d.]+) ([\d.]+) \/ 0\.7\)\)/);
    assert.ok(fallback, "the backdrop has no literal fallback");
    const canvas = readTheme().colors.get("longan-950")!.oklch;
    assert.deepEqual(fallback.slice(1).map(Number), [canvas.l, canvas.c, canvas.h]);
  });
});

describe("the compiled bundle", () => {
  test("safelists every role utility", () => {
    // Every brace group that lists role utilities must list all of them.
    const groups = [...read("bundle.css").matchAll(/\{([^{}]*\bcanvas\b[^{}]*)\}/g)].map((m) => m[1].split(","));
    assert.ok(groups.length >= 3, "bundle.css has no role safelist");
    const utilities = roles.map(roleUtility).filter((u) => u !== null);
    assert.equal(utilities.length, 29);
    for (const group of groups) for (const utility of utilities) assert.ok(group.includes(utility), `a safelist group is missing ${utility}`);
  });
});

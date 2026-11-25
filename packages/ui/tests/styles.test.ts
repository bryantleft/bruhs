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
  test("take every colour from a role", () => {
    // No --color- variable at all: an app may define one with a role's utility name, and components must not follow it.
    const colourFunctions = /\b(?:rgba?|hsla?|oklch|oklab|lab|lch|hwb|color)\(/g;
    for (const [file, css] of [["components.css", components], ["index.css base layers", baseLayers]] as const) {
      assert.deepEqual(css.match(/var\(--color-[\w-]*/g) ?? [], [], `${file} reads a --color- variable`);
      assert.deepEqual(css.match(/#[0-9a-fA-F]{3,8}\b/g) ?? [], [], `${file} has a hex colour`);
      assert.deepEqual(css.match(/\b(?:white|black)\b(?!-space)/g) ?? [], [], `${file} names a colour`);
    }
    // One literal is allowed: the dialog backdrop's fallback, held to the scrim's value below.
    assert.deepEqual(components.match(colourFunctions), ["oklch("]);
    assert.equal(baseLayers.match(colourFunctions), null);
  });
  test("mix every ring at a ring strength", () => {
    // A literal percentage, or the ink on its own, would not grow stronger with increased contrast.
    const mixes = components.match(/color-mix\(in oklab, var\(--role-ring\) [^,]+, transparent\)/g) ?? [];
    assert.equal(mixes.length, components.match(/var\(--role-ring\)/g)?.length, "the ring role is used outside a ring mix");
    for (const mix of mixes) assert.match(mix, /var\(--role-ring\) var\(--(?:ring-(?:5|10|15|20)|surface-ring)\), transparent\)$/, `${mix} doesn't use a ring strength`);
    for (const set of components.match(/--surface-ring:[^;]+/g) ?? []) assert.match(set, /^--surface-ring: var\(--ring-(?:5|10|15|20)\)$/, `${set} isn't a ring strength`);
  });
  test("strengthen the soft buttons' rings with increased contrast", () => {
    // A literal percentage would leave their edges as they are while every neutral ring grows stronger.
    for (const [tone, role] of [["btn-soft", "accent"], ["btn-soft-danger", "status-critical"]] as const) {
      const body = components.match(new RegExp(`\\.${tone} \\{([^}]*)\\}`))?.[1];
      assert.ok(body, `${tone} has no rule`);
      assert.ok(body.includes(`box-shadow: inset 0 0 0 1px color-mix(in oklab, var(--role-${role}) var(--ring-20), transparent);`), `${tone}'s ring isn't mixed at a ring strength`);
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
  test("give an island its text colour, at no specificity", () => {
    // Text colour inherits as a colour, not as a variable, so an element that sets the appearance sets it again.
    assert.match(baseLayers, /(?:^|[\s}]):where\(\[data-theme\]\) \{\s*color: var\(--role-text\);\s*\}/);
  });
  test("give a destructive row the soft danger pairing when highlighted", () => {
    // The critical colour alone falls to 3.50:1 on a highlighted row in dark. The contrast checks hold the soft
    // danger text on its fill over every surface.
    const rule = (selector: RegExp) => [...components.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter((match) => selector.test(match[1])).map((match) => ({ selectors: match[1].split(",").map((part) => part.trim()), body: match[2] }));
    const rest = rule(/^\s*\.menu-item-danger\s*$/);
    assert.equal(rest.length, 1, "menu-item-danger has no resting rule");
    assert.match(rest[0].body, /color: var\(--role-status-critical\);/);
    // Every state that highlights a row has its destructive counterpart, with the same selectors.
    const plain = rule(/\.menu-item(?!-)[^{}]*(?:\[|:hover)/).filter((found) => found.body.includes("var(--role-fill-hover)"));
    const danger = rule(/\.menu-item-danger[^{}]*(?:\[|:hover)/);
    assert.ok(plain.length >= 2, "the plain row's highlight rules were not found");
    assert.deepEqual(danger.map((found) => found.selectors), plain.map((found) => found.selectors.map((selector) => selector.replace(".menu-item", ".menu-item-danger"))));
    for (const { body } of danger) {
      assert.match(body, /background-color: var\(--role-danger-soft-hover\);/);
      assert.match(body, /color: var\(--role-danger-soft-text\);/);
    }
  });
  test("keep the raised scroll thumb through an island", () => {
    // An island restates the plain thumb, which is under 3:1 on a raised surface in dark. The same surfaces that
    // point at the raised thumb must point an island inside them at it again.
    const list = (selectors: string) => selectors.split(",").map((selector) => selector.trim()).sort();
    const raised = components.match(/([^{}]+)\{\s*--role-scrollbar: var\(--role-scrollbar-raised\);\s*--role-scrollbar-hover: var\(--role-scrollbar-raised-hover\);\s*\}/);
    assert.ok(raised, "no surface points at the raised thumb");
    const island = components.match(/:where\(([^)]+)\) \[data-theme\] \{\s*--role-scrollbar: var\(--role-scrollbar-raised\);\s*--role-scrollbar-hover: var\(--role-scrollbar-raised-hover\);\s*\}/);
    assert.ok(island, "an island inside a raised surface takes the plain thumb again");
    assert.deepEqual(list(island[1]), list(raised[1]));
  });
  test("keep --surface-ring a percentage an app can override", () => {
    assert.ok(components.includes("color-mix(in oklab, var(--role-ring) var(--surface-ring), transparent)"));
    assert.ok(components.includes("--surface-ring: var(--ring-5);"));
  });
  test("give the dialog backdrop a literal to fall back on, the scrim's own dark value", () => {
    // Where ::backdrop inherits no variables the literal is all there is, so it must not drift from the role.
    const scrim = semanticColors.scrim.dark;
    assert.ok(typeof scrim === "object" && "token" in scrim, "the scrim is no longer one colour at an alpha");
    const fallback = components.match(/var\(--role-scrim, oklch\(([\d.]+) ([\d.]+) ([\d.]+) \/ ([\d.]+)\)\)/);
    assert.ok(fallback, "the backdrop has no literal fallback");
    const { l, c, h } = readTheme().colors.get(scrim.token)!.oklch;
    assert.deepEqual(fallback.slice(1).map(Number), [l, c, h, scrim.alpha]);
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

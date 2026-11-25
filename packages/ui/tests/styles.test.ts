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

/** The body of the first block whose prelude is `prelude`, and where it ends in `css`. */
function block(css: string, prelude: string): { body: string; end: number } | null {
  const at = css.indexOf(`${prelude} {`);
  if (at < 0) return null;
  const open = css.indexOf("{", at);
  for (let depth = 0, i = open; i < css.length; i++) {
    if (css[i] === "{") depth += 1;
    if (css[i] === "}" && --depth === 0) return { body: css.slice(open + 1, i), end: i + 1 };
  }
  return null;
}

/** Every innermost rule: its selectors and its declarations. */
const rulesIn = (css: string) => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((match) => ({ selectors: match[1].split(/,(?![^(]*\))/).map((part) => part.trim()), body: match[2] }));

describe("in forced colours, the theme's own styles", () => {
  // Windows contrast themes: the browser paints its own palette and drops every box-shadow.
  const forced = block(components, "@media (forced-colors: active)");
  const inside = forced?.body ?? "";
  const outside = forced ? components.replace(inside, "") : components;
  const forcedRules = rulesIn(inside);
  const having = (...declarations: string[]) => forcedRules.filter((rule) => declarations.every((declaration) => rule.body.includes(declaration)));
  const selectorsHaving = (...declarations: string[]) => new Set(having(...declarations).flatMap((rule) => rule.selectors));

  test("come last, so they win over the rules above at equal specificity", () => {
    assert.ok(forced, "components.css has no forced-colours block");
    assert.match(components.slice(forced.end, components.indexOf("@keyframes")), /^\s*\}\s*$/, "rules follow the forced-colours block");
  });
  test("draw an outline wherever a ring was a box-shadow", () => {
    // A class that rests with a ring. States are held by the tests below.
    const ringed = rulesIn(outside).filter((rule) => rule.body.includes("box-shadow:")).flatMap((rule) => rule.selectors).filter((selector) => /^\.[\w-]+$/.test(selector));
    assert.ok(ringed.includes(".surface-card") && ringed.includes(".input") && ringed.includes(".btn-outline"), "the ringed classes were not found");
    const outlined = selectorsHaving("outline: 1px solid CanvasText;", "outline-offset: -1px;");
    for (const selector of ringed) assert.ok(outlined.has(selector), `${selector} has a ring and no outline in forced colours`);
  });
  test("give focus back to everything that took an outline", () => {
    // The outline that stands in for a ring would otherwise replace the focus ring, which is an outline too.
    const outlined = selectorsHaving("outline: 1px solid CanvasText;", "outline-offset: -1px;");
    const focus = having("outline: 2px solid Highlight;").flatMap((rule) => rule.selectors).join(", ");
    assert.ok(outlined.size > 0 && focus.length > 0, "no focus rule in forced colours");
    for (const selector of outlined) assert.match(focus, new RegExp(`${selector.replace(".", "\\.")}(?![\\w-])[^,]*:focus-visible`), `${selector} loses its focus ring in forced colours`);
  });
  test("fill highlighted rows and the selected segment with the system's highlight pair", () => {
    // Told apart by tone alone, they would all be the canvas colour. Every selector that fills a row or a segment
    // needs its counterpart, and so does everything inside it: nothing in there is forced any more.
    const states = [...new Set(rulesIn(outside).filter((rule) => /background-color: var\(--role-(?:fill-hover|danger-soft-hover|control-raised)\)/.test(rule.body)).flatMap((rule) => rule.selectors).filter((selector) => /^\.(?:menu-item|segmented-item)/.test(selector)).map((selector) => selector.replace(".menu-item-danger", ".menu-item")))];
    assert.ok(states.length >= 6, `only ${states.length} highlight selectors were found`);
    const filled = selectorsHaving("forced-color-adjust: none;", "background-color: Highlight;", "color: HighlightText;");
    const within = selectorsHaving("color: HighlightText !important;", "background-color: transparent !important;");
    for (const selector of states) {
      assert.ok(filled.has(selector), `${selector} has no highlight in forced colours`);
      assert.ok(within.has(`${selector} *`), `what is inside ${selector} keeps its own colours in forced colours`);
    }
  });
  test("grey out what is disabled, at full opacity", () => {
    const faded = rulesIn(outside).filter((rule) => /opacity: 0\.[1-9]/.test(rule.body)).flatMap((rule) => rule.selectors);
    assert.ok(faded.includes(".btn:disabled") && faded.includes('.menu-item[aria-disabled="true"]'), "the disabled rules were not found");
    const greyed = selectorsHaving("opacity: 1;", "color: GrayText;");
    for (const selector of faded) assert.ok(greyed.has(selector), `${selector} is faded, not greyed, in forced colours`);
  });
  test("keep what was drawn with a background alone", () => {
    assert.ok(selectorsHaving("background-color: GrayText;").has(".braille-meter > i"), "unlit meter dots disappear");
    const lit = selectorsHaving("background-color: CanvasText;");
    for (const selector of rulesIn(outside).flatMap((rule) => rule.selectors).filter((selector) => selector.includes("[data-lit]"))) assert.ok(lit.has(selector), `${selector} disappears`);
    assert.ok(selectorsHaving("forced-color-adjust: none;", "background-image: radial-gradient(circle, CanvasText 1px, transparent 1.5px);").has(".dither-rule"), "the dotted rule disappears");
    // Every side of a border is forced to one colour, which would close the spinner's gap.
    assert.ok(selectorsHaving("border-right-color: Canvas;").has(".spinner"), "the spinner's gap closes");
  });
  test("name system colours only", () => {
    assert.ok(inside.length > 0, "components.css has no forced-colours block");
    assert.deepEqual(inside.match(/var\(--(?:role|color)-[\w-]+/g) ?? [], []);
    for (const value of inside.match(/(?<=(?:color|outline|background-image): )[^;]+/g) ?? []) {
      for (const word of value.replace(/radial-gradient\(circle,|\d[\w.%-]*|solid|!important|[(),]/g, " ").split(/\s+/).filter(Boolean)) {
        assert.ok(["Canvas", "CanvasText", "ButtonText", "Highlight", "HighlightText", "GrayText", "transparent"].includes(word), `${word} is not a system colour`);
      }
    }
  });
  test("colour the focus ring and the scroll thumb in the base layer", () => {
    const bodies: string[] = [];
    for (let rest = baseLayers, found = block(rest, "@media (forced-colors: active)"); found; found = block(rest, "@media (forced-colors: active)")) {
      bodies.push(found.body);
      rest = rest.slice(found.end);
    }
    assert.ok(bodies.length > 0, "index.css has no forced-colours rules in its base layer");
    const rules = rulesIn(bodies.join("\n"));
    assert.ok(rules.some((rule) => rule.selectors.includes(":focus-visible") && rule.body.includes("outline-color: Highlight;")), "the focus ring has no system colour");
    assert.ok(rules.some((rule) => rule.selectors.includes("*::-webkit-scrollbar-thumb") && rule.body.includes("background-color: CanvasText;")), "the scroll thumb has no system colour");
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

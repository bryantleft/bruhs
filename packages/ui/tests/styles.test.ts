import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";
import { roleUtility, roleVariable } from "../scripts/lib/roles.ts";
import { readTheme } from "../scripts/lib/theme.ts";
import { semanticColors, type SemanticColor } from "../src/lib/semantic.ts";
import { compile } from "./compile.ts";

const read = (name: string) => readFileSync(new URL(`../src/styles/${name}`, import.meta.url), "utf8");
const strip = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, "");
const components = strip(read("components.css"));
const index = strip(read("index.css"));
const base = strip(read("base.css"));
const baseLayers = [...base.matchAll(/@layer base \{([\s\S]*?)\n\}/g)].map((m) => m[1]).join("\n");
const roles = Object.keys(semanticColors) as SemanticColor[];

describe("the stylesheet without the components", () => {
  test("holds the tokens and the utilities, and no component class", () => {
    const css = compile("btn text-h1 bg-persimmon-500", { sheet: "base" });
    assert.match(css, /\.text-h1 \{/);
    assert.match(css, /--color-persimmon-500:/);
    for (const name of ["btn", "dialog", "prose"]) assert.doesNotMatch(css, new RegExp(`\\.${name}[ ,{:]`), `base.css carries .${name}`);
  });
  test("is what the whole theme starts from", () => {
    assert.match(compile("btn text-h1 bg-persimmon-500", { sheet: "index" }), /\.btn \{/);
    assert.deepEqual(index.split("\n").map((line) => line.trim()).filter(Boolean), ['@import "./base.css";', '@import "./components.css";']);
  });
  test("carries the theme block and the icons, and leaves the components out", () => {
    assert.match(base, /@theme \{/);
    assert.match(base, /^@plugin "\.\.\/lib\/icons\/plugin\.mjs";$/m);
    assert.doesNotMatch(base, /components\.css/);
  });
});

describe("the named animations", () => {
  const PAIRS = ["fade", "rise", "drop", "pop"] as const;
  const css = compile(PAIRS.flatMap((name) => [`animate-${name}-in`, `animate-${name}-out`]).join(" "));
  /** A utility's rule as Tailwind writes it, down to the brace that closes it. */
  const ruleOf = (name: string): string => css.match(new RegExp(`\\n  \\.${name} \\{\\n([\\s\\S]*?)\\n  \\}`))?.[1] ?? "";

  test("an entrance runs for the standard duration and a leaving for the fast one, unless a duration or an easing is beside it", () => {
    for (const name of PAIRS) {
      assert.ok(ruleOf(`animate-${name}-in`).includes("animation: bruhs-in var(--tw-duration, var(--duration-standard)) var(--tw-ease, var(--ease-entrance)) both;"), `animate-${name}-in`);
      assert.ok(ruleOf(`animate-${name}-out`).includes("animation: bruhs-out var(--tw-duration, var(--duration-fast)) var(--tw-ease, var(--ease-exit)) both;"), `animate-${name}-out`);
    }
  });
  test("each pair says how far it travels and what size it starts from, and nothing more", () => {
    const moves = { fade: ["0", "1"], rise: ["var(--motion-distance)", "1"], drop: ["calc(var(--motion-distance) * -1)", "1"], pop: ["0", "var(--motion-pop)"] } as const;
    for (const name of PAIRS) {
      for (const way of ["in", "out"]) {
        const rule = ruleOf(`animate-${name}-${way}`);
        assert.ok(rule.includes(`--motion-y: ${moves[name][0]};`), `animate-${name}-${way} travels ${rule.match(/--motion-y: [^;]+/)?.[0]}`);
        assert.ok(rule.includes(`--motion-scale: ${moves[name][1]};`), `animate-${name}-${way} starts at ${rule.match(/--motion-scale: [^;]+/)?.[0]}`);
      }
    }
  });
  test("none of them runs with reduced motion", () => {
    for (const name of PAIRS) for (const way of ["in", "out"]) assert.match(ruleOf(`animate-${name}-${way}`), /@media \(prefers-reduced-motion: reduce\) \{\s+animation: none;\s+\}/, `animate-${name}-${way}`);
  });
  test("the two keyframes move opacity, place and size, from the pair's own values", () => {
    const frame = (name: string): string => css.match(new RegExp(`@keyframes ${name} \\{([\\s\\S]*?)\\n\\}`))?.[1] ?? "";
    for (const [name, end] of [["bruhs-in", "from"], ["bruhs-out", "to"]] as const) {
      const body = frame(name);
      assert.match(body, new RegExp(`${end} \\{`), `${name} has no ${end}`);
      for (const line of ["opacity: 0;", "translate: 0 var(--motion-y, 0);", "scale: var(--motion-scale, 1);"]) assert.ok(body.includes(line), `${name} lacks ${line}`);
    }
  });
  test("the distance and the starting size are two variables, which the dialog reads too", () => {
    assert.match(baseLayers, /--motion-distance: 0\.5rem;/);
    assert.match(baseLayers, /--motion-pop: 0\.96;/);
    assert.equal(components.match(/scale: var\(--motion-pop\);/g)?.length, 2, "the dialog opens and closes from the pop size");
    assert.equal(components.match(/scale: 0\.96/g), null);
  });
});

describe("a tone", () => {
  test("costs nothing until a page names it", () => {
    const named = compile("tone-pandan");
    assert.match(named, /\.tone-pandan \{/);
    assert.doesNotMatch(named, /\.tone-lychee/);
    assert.doesNotMatch(compile("btn"), /\.tone-/);
  });
  test("is in the compiled bundle's list, all eleven", () => {
    const bundle = read("bundle.css");
    assert.match(bundle, /@source inline\("tone-\{lychee,persimmon,durian,pandan,blueberry,mangosteen,dragonfruit,accent,normal,warning,critical\}"\);/);
  });
});

/** A rule's declarations in components.css, by its whole selector. */
const ruleOf = (selector: string): string => {
  const at = components.indexOf(`\n  ${selector} {\n`);
  assert.ok(at >= 0, `components.css has no rule for ${selector}`);
  return components.slice(at, components.indexOf("\n  }", at));
};
/** The forced-colors block, which ends the file. */
const forced = components.slice(components.indexOf("@media (forced-colors: active) {"));

describe("badge and link", () => {
  test("a badge is soft, and takes the tone beside it or the neutral look", () => {
    const badge = ruleOf(".badge");
    assert.ok(badge.includes("background-color: var(--tone-soft, var(--role-fill));"));
    assert.ok(badge.includes("color: var(--tone-soft-text, var(--role-text-secondary));"));
    assert.ok(badge.includes("box-shadow: inset 0 0 0 1px var(--tone-ring, color-mix(in oklab, var(--role-ring) var(--ring-10), transparent));"));
    assert.ok(badge.includes("border-radius: var(--radius-grape);"));
  });
  test("an outline badge has no fill, takes the ink, and an edge that increased contrast strengthens", () => {
    const outline = ruleOf(".badge-outline");
    assert.ok(outline.includes("background-color: transparent;"));
    assert.ok(outline.includes("color: var(--tone-ink, var(--role-text));"));
    // The ring at its strongest step, drawn twice: about 36%, and 75% with increased contrast. A flat percentage would stay.
    assert.ok(outline.includes("--badge-ring: var(--tone-ring, color-mix(in oklab, var(--role-ring) var(--ring-20), transparent));"));
    assert.ok(outline.includes("box-shadow: inset 0 0 0 1px var(--badge-ring), inset 0 0 0 1px var(--badge-ring);"));
  });
  test("a badge leaves the padding beside an icon to a utility, as a button does", () => {
    // CSS can't see whether bare words come before an icon or after it: an icon beside text is the first element and
    // the last. A rule that guessed took the padding off both sides.
    assert.equal(components.includes('.badge:has(> [class*="icon-"]'), false);
  });
  test("a link takes the tone's ink or the accent, with a line at 40% of its color that is whole under the pointer", () => {
    const link = ruleOf(".link");
    assert.ok(link.includes("color: var(--tone-ink, var(--role-accent));"));
    assert.ok(link.includes("text-decoration-color: color-mix(in oklab, currentColor 40%, transparent);"));
    assert.ok(link.includes("text-underline-offset: 3px;"));
    assert.match(components, /@media \(hover: hover\) \{\s+\.link:hover \{\s+text-decoration-color: currentColor;/);
    assert.ok(ruleOf(".link-quiet").includes("color: inherit;"));
  });
  test("long text draws the same link", () => {
    // One look for a link, whether a class or long text draws it.
    assert.ok(ruleOf(".prose a:not([class])").includes("text-underline-offset: 3px;"));
    assert.ok(ruleOf(".prose a:not([class])").includes("text-decoration-color: color-mix(in oklab, var(--role-accent) 40%, transparent);"));
  });
  test("a badge keeps an edge in forced colors", () => {
    assert.match(forced.slice(0, forced.indexOf("outline: 1px solid CanvasText;")), /\n    \.badge,\n/);
  });
});

describe("the theme's own styles", () => {
  test("take every colour from a role", () => {
    // No --color- variable at all: an app may define one with a role's utility name, and components must not follow it.
    const colourFunctions = /\b(?:rgba?|hsla?|oklch|oklab|lab|lch|hwb|color)\(/g;
    for (const [file, css] of [["components.css", components], ["base.css base layers", baseLayers]] as const) {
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
    assert.ok(base.includes('@import "./roles.css";'));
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
    // Every character of the selector is taken as written: one may hold a :not() or a child sign.
    for (const selector of outlined) assert.match(focus, new RegExp(`${selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\w-])[^,]*:focus-visible`), `${selector} loses its focus ring in forced colours`);
  });
  test("name a system colour for every focus ring the rules above colour", () => {
    // A more specific rule above keeps its outline colour, a role the browser then replaces with a colour of its
    // own: Firefox uses the text colour, which an invalid field's edge already is.
    const coloured = rulesIn(outside).filter((rule) => /outline(?:-color)?:/.test(rule.body)).flatMap((rule) => rule.selectors).filter((selector) => selector.includes(":focus-visible"));
    assert.ok(coloured.includes('.input[aria-invalid="true"]:focus-visible') && coloured.includes(".btn-danger:focus-visible"), "the coloured focus rings were not found");
    const named = new Set(forcedRules.filter((rule) => /outline(?:-color)?: [^;]*Highlight/.test(rule.body)).flatMap((rule) => rule.selectors));
    for (const selector of coloured) assert.ok(named.has(selector), `${selector} keeps a role colour for its focus ring in forced colours`);
  });
  test("never draw a hover outline over the focus ring", () => {
    const hovered = forcedRules.filter((rule) => /outline: /.test(rule.body)).flatMap((rule) => rule.selectors).filter((selector) => selector.includes(":hover"));
    assert.ok(hovered.length > 0, "no hover outline in forced colours");
    for (const selector of hovered) assert.ok(selector.includes(":not(:focus-visible)"), `${selector} replaces the focus ring while the pointer is over it`);
  });
  test("frame highlighted rows and the selected segment in the system's highlight colour", () => {
    // Told apart by tone alone, they would all be the canvas colour. The frame is a border on ::after, which leaves
    // the outline for the focus ring and touches nothing inside the row.
    const states = [...new Set(rulesIn(outside).filter((rule) => /background-color: var\(--role-(?:fill-hover|danger-soft-hover|control-raised)\)/.test(rule.body)).flatMap((rule) => rule.selectors).filter((selector) => /^\.(?:menu-item|segmented-item)/.test(selector)).map((selector) => selector.replace(".menu-item-danger", ".menu-item")))];
    assert.ok(states.length >= 6, `only ${states.length} highlight selectors were found`);
    const framed = selectorsHaving('content: "";', "position: absolute;", "inset: 0;", "border: 2px solid Highlight;", "border-radius: inherit;", "pointer-events: none;");
    for (const selector of states) assert.ok(framed.has(`${selector}::after`), `${selector} has no frame in forced colours`);
    const anchored = selectorsHaving("position: relative;");
    assert.ok(anchored.has(".menu-item") && anchored.has(".segmented-item"), "the frame has nothing to sit against");
  });
  test("leave forcing on wherever an app puts content", () => {
    // With forcing off an app's own colours come back. A background utility on a highlighted row once put dark text
    // on a dark fill, and marks inside the row were cleared. Only the dotted rule, which holds nothing, turns it off.
    assert.deepEqual([...selectorsHaving("forced-color-adjust: none;")], [".dither-rule"]);
    // The one thing forced on a row's contents: grey, when the row is disabled.
    for (const rule of having("!important")) assert.match(rule.body, /^\s*color: GrayText !important;\s*$/, `${rule.selectors.join(", ")} overrides what an app set`);
  });
  test("grey out what is disabled, at full opacity", () => {
    const faded = rulesIn(outside).filter((rule) => /opacity: 0\.[1-9]/.test(rule.body)).flatMap((rule) => rule.selectors);
    assert.ok(faded.includes(".btn:disabled") && faded.includes('.menu-item[aria-disabled="true"]'), "the disabled rules were not found");
    const greyed = selectorsHaving("opacity: 1;", "color: GrayText;");
    for (const selector of faded) assert.ok(greyed.has(selector), `${selector} is faded, not greyed, in forced colours`);
    // What is inside keeps the colour the browser forces, so it is greyed too. A field holds nothing.
    const within = selectorsHaving("color: GrayText !important;");
    for (const selector of faded.filter((found) => !found.startsWith(".input"))) assert.ok(within.has(`${selector} *`), `what is inside ${selector} isn't greyed in forced colours`);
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
    for (const value of inside.match(/(?<=(?:color|outline|border|background-image): )[^;]+/g) ?? []) {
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
    assert.ok(bodies.length > 0, "base.css has no forced-colours rules in its base layer");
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

  test("safelists the core icons and Bruhs' own, in their three sizes, and no others", () => {
    // A page on the bundle has no Tailwind to write a class when it is used, so the bundle carries the icons the apps
    // use, and the faces and the fruits, which no other library has.
    const core = Object.keys(JSON.parse(read("../lib/icons/core.json")));
    const own = Object.keys(JSON.parse(read("../lib/icons/bruhs.json"))).filter((name) => !core.includes(name));
    const line = read("bundle.css").match(/@source inline\("icon-\{([^}]*)\}\{([^}]*)\}"\);/);
    assert.ok(line, "bundle.css has no icon safelist");
    assert.equal(own.length, 16);
    assert.deepEqual(line[1].split(",").slice(0, core.length), core);
    assert.deepEqual(line[1].split(",").slice(core.length).toSorted(), own.toSorted());
    assert.deepEqual(line[2].split(","), ["", "/20", "/24"]);
    assert.equal(read("bundle.css").match(/@source inline\("[^"]*icon-/g)?.length, 1, "bundle.css safelists icons in more than one place");
  });

  test("keeps the package's tests out of its scan", () => {
    // Tailwind reads the package's own files for class names, and a class only a test names would ship in the bundle.
    assert.match(read("bundle.css"), /^@source not "\.\.\/\.\.\/tests";$/m);
  });

  test("is finished by taking the theme's root-path font rules out", () => {
    const scripts = JSON.parse(read("../../package.json")).scripts;
    for (const name of ["build", "build:unminified"]) assert.match(scripts[name], /tailwindcss -i \.\/src\/styles\/bundle\.css -o \.\/dist\/bruhs\.css(?: --minify)? && node scripts\/finish-bundle\.mjs/, `${name} does not finish the bundle`);
  });
});

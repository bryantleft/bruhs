import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";
import { roleUtility, roleVariable } from "../scripts/lib/roles.ts";
import { readTheme } from "../scripts/lib/theme.ts";
import { contrastChecks, semanticColors, type SemanticColor, surfaceRoles } from "../src/lib/semantic.ts";
import { loadTables } from "../src/lib/icons/load.mjs";
import { dataUrl, drawingOf, svgOf } from "../src/lib/icons/table.mjs";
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
      // A fade has keyframes of its own, which move nothing.
      const frames = name === "fade" ? "bruhs-fade" : "bruhs";
      assert.ok(ruleOf(`animate-${name}-in`).includes(`animation: ${frames}-in var(--tw-duration, var(--duration-standard)) var(--tw-ease, var(--ease-entrance)) backwards;`), `animate-${name}-in`);
      assert.ok(ruleOf(`animate-${name}-out`).includes(`animation: ${frames}-out var(--tw-duration, var(--duration-fast)) var(--tw-ease, var(--ease-exit)) both;`), `animate-${name}-out`);
    }
  });
  test("an entrance holds its first frame until it starts and leaves nothing once it has ended, and a leaving holds its last", () => {
    // Filled forwards, an ended entrance would go on placing the element's fixed descendants against it for good.
    for (const name of PAIRS) {
      assert.match(ruleOf(`animate-${name}-in`), /animation: [^;]* backwards;/, `animate-${name}-in`);
      assert.match(ruleOf(`animate-${name}-out`), /animation: [^;]* both;/, `animate-${name}-out`);
    }
  });
  test("each pair says how far it travels and what size it starts from, and nothing more", () => {
    const moves = { rise: ["var(--motion-distance)", "1"], drop: ["calc(var(--motion-distance) * -1)", "1"], pop: ["0", "var(--motion-pop)"] } as const;
    for (const name of ["rise", "drop", "pop"] as const) {
      for (const way of ["in", "out"]) {
        const rule = ruleOf(`animate-${name}-${way}`);
        assert.ok(rule.includes(`--motion-y: ${moves[name][0]};`), `animate-${name}-${way} travels ${rule.match(/--motion-y: [^;]+/)?.[0]}`);
        assert.ok(rule.includes(`--motion-scale: ${moves[name][1]};`), `animate-${name}-${way} starts at ${rule.match(/--motion-scale: [^;]+/)?.[0]}`);
      }
    }
    // A fade travels nowhere and says nothing of place or size.
    for (const way of ["in", "out"]) assert.doesNotMatch(ruleOf(`animate-fade-${way}`), /--motion-/, `animate-fade-${way}`);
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
  test("a fade's keyframes move opacity alone", () => {
    // A place or a size written at all, even at rest, makes the element the box its fixed descendants are placed
    // against. A page that fades in must not move the bar fixed inside it.
    const frame = (name: string): string => css.match(new RegExp(`@keyframes ${name} \\{([\\s\\S]*?)\\n\\}`))?.[1] ?? "";
    for (const [name, end] of [["bruhs-fade-in", "from"], ["bruhs-fade-out", "to"]] as const) {
      const body = frame(name);
      assert.match(body, new RegExp(`${end} \\{\\s*opacity: 0;\\s*\\}`), `${name}: ${body.trim()}`);
      assert.doesNotMatch(body, /translate|scale/, name);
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
    assert.match(bundle, /@source inline\("tone-\{lychee,persimmon,durian,pandan,blueberry,mangosteen,dragonfruit,accent,normal,warning,critical,none\}"\);/);
  });
});

/** A rule's declarations in components.css, by its whole selector. */
const ruleOf = (selector: string): string => {
  const start = `\n  ${selector} {\n`;
  let at = components.indexOf(start);
  // Where it ends a list of selectors, the rule is that list's and not its own.
  while (at > 0 && components[at - 1] === ",") at = components.indexOf(start, at + 1);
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
    // An icon in a link takes its own margin, as a badge takes its padding: no rule can tell an icon before bare words
    // from one after them.
    assert.doesNotMatch(components, /\.link > \[class/);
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

describe("the form classes", () => {
  const compiled = compile("btn");
  /** A rule's declarations in the compiled theme, by its whole selector. */
  const built = (selector: string): string => {
    const at = compiled.indexOf(`\n  ${selector} {\n`);
    assert.ok(at >= 0, `the compiled theme has no rule for ${selector}`);
    return compiled.slice(at, compiled.indexOf("\n  }\n", at));
  };
  const tables = loadTables();
  const maskOf = (name: string): string => {
    const drawing = drawingOf(tables, name, 16);
    assert.ok(drawing, `no drawing of ${name}`);
    return `mask: ${dataUrl(svgOf(drawing))} center / 100% 100% no-repeat;`;
  };

  test("a field stacks its label, its control and the words under it, and gives a plain label or a legend the label type", () => {
    const field = ruleOf(".field");
    assert.ok(field.includes("flex-direction: column;") && field.includes("gap: --spacing(2);"));
    // A fieldset is as wide as its longest word unless it is told it may be narrower.
    assert.ok(field.includes("min-width: 0;"));
    const label = ruleOf(".field > label:not([class]),\n  .field > legend");
    for (const line of ["color: var(--role-text);", "font-family: var(--font-argon), var(--font-fallback);", "font-size: 0.875rem;", "font-weight: 500;"]) assert.ok(label.includes(line), line);
    // A fieldset's gap never reaches its legend.
    assert.ok(ruleOf(".field > legend").includes("margin-bottom: --spacing(2);"));
    assert.ok(ruleOf(".field-help").includes("color: var(--role-text-secondary);"));
    assert.ok(ruleOf(".field-error").includes("color: var(--role-status-critical);"));
  });
  test("the small field is set in the small body size, and is as tall as a small button", () => {
    for (const selector of [".input-sm", ".select-sm > select"]) {
      for (const line of ["font-size: 0.875rem;", "line-height: 1.5;", "min-height: 1.875rem;"]) assert.ok(ruleOf(selector).includes(line), `${selector}: ${line}`);
    }
    assert.ok(ruleOf(".input-sm").includes("padding: --spacing(1) --spacing(2.5);"));
  });
  test("a select is a wrapper that draws the field and the theme's own caret, around a native control", () => {
    const wrapper = ruleOf(".select");
    assert.ok(wrapper.includes("background-color: var(--role-fill);"));
    assert.ok(wrapper.includes("box-shadow: inset 0 0 0 1px color-mix(in oklab, var(--role-ring) var(--ring-10), transparent);"));
    const control = ruleOf(".select > select");
    // As wide as its wrapper, which also lets it narrow below its longest option.
    for (const line of ["appearance: none;", "width: 100%;", "line-height: 1.6;"]) assert.ok(control.includes(line), line);
    assert.ok(built(".select::after").includes(maskOf("caret-down")), "the caret is not the caret-down drawing");
    assert.ok(ruleOf(".select::after").includes("color: var(--role-text-secondary);"));
  });
  test("a select shows focus, an invalid value and a disabled control on its wrapper", () => {
    assert.ok(ruleOf(".select > select:focus-visible").includes("outline: none;"));
    const focus = ruleOf(".select:has(> select:focus-visible)");
    assert.ok(focus.includes("outline: 2px solid var(--role-accent);") && focus.includes("outline-offset: -1px;"));
    assert.ok(ruleOf('.select:has(> select[aria-invalid="true"])').includes("box-shadow: inset 0 0 0 1px color-mix(in oklab, var(--role-status-critical) 40%, transparent);"));
    assert.ok(ruleOf('.select:has(> select[aria-invalid="true"]:focus-visible)').includes("outline-color: var(--role-status-critical);"));
    assert.ok(ruleOf(".select:has(> select:disabled)").includes("opacity: 0.6;"));
  });
  test("a checkbox and a radio are the native input, with a field's fill and a ring until they are chosen", () => {
    const box = ruleOf(".checkbox,\n  .radio");
    for (const line of ["appearance: none;", "display: inline-grid;", "width: 1rem;", "height: 1rem;", "background-color: var(--role-fill);", "box-shadow: inset 0 0 0 1px color-mix(in oklab, var(--role-ring) var(--ring-20), transparent);", "border-radius: var(--radius-seed);"]) assert.ok(box.includes(line), line);
    assert.ok(ruleOf(".radio").includes("border-radius: var(--radius-orb);"));
    const chosen = ruleOf(".checkbox:checked,\n  .checkbox:indeterminate,\n  .radio:checked");
    assert.ok(chosen.includes("background-color: var(--role-accent-fill);"));
  });
  test("the check is the theme's own icon, in the color of a primary button's label", () => {
    assert.ok(built(".checkbox::before").includes(maskOf("check")), "the mark is not the check drawing");
    const mark = ruleOf(".checkbox::before,\n  .radio::before");
    assert.ok(mark.includes("color: var(--role-on-accent-fill);") && mark.includes("background-color: currentColor;"));
    // The icon comes at 16px. Told to size itself, it fills the box at whatever size a utility gives that.
    const check = ruleOf(".checkbox::before");
    assert.ok(check.includes("@apply icon-check;") && check.includes("width: auto;") && check.includes("height: auto;") && check.includes("margin: 6.25%;"));
    const dot = ruleOf(".radio::before");
    assert.ok(dot.includes("place-self: center;") && dot.includes("width: 37.5%;") && dot.includes("height: 37.5%;"));
  });
  test("a chosen control keeps its fill and its mark on paper, where a background is otherwise left out", () => {
    for (const selector of [".checkbox,\n  .radio", ".checkbox::before,\n  .radio::before", ".toggle", ".toggle::before"]) assert.ok(ruleOf(selector).includes("print-color-adjust: exact;"), selector);
  });
  test("the mark's growing and the knob's slide run only for someone who has not asked for less motion", () => {
    const still = components.slice(0, components.indexOf("@media (forced-colors: active) {"));
    const moving = [...still.matchAll(/@media \(prefers-reduced-motion: no-preference\) \{\n([\s\S]*?)\n  \}\n/g)].map((match) => match[1]).join("\n");
    assert.match(moving, /\.checkbox::before,\n    \.radio::before \{\n      transition-property: opacity, scale;/);
    assert.match(moving, /\.toggle::before \{\n      transition-property: translate, background-color;/);
    // Outside it, only what fades is eased.
    assert.ok(ruleOf(".checkbox::before,\n  .radio::before").includes("transition-property: opacity;"));
    assert.ok(ruleOf(".toggle::before").includes("transition-property: background-color;"));
  });
  test("a checkbox that is partly chosen shows a bar, not the check", () => {
    const bar = ruleOf(".checkbox:indeterminate::before");
    assert.ok(bar.includes("mask: linear-gradient(currentColor, currentColor) center / 50% 0.125rem no-repeat;") && bar.includes("margin: 0;"));
  });
  test("a toggle's knob is a quiet mark when it is off, and the color of a primary button's label when it is on", () => {
    assert.ok(ruleOf(".toggle::before").includes("background-color: var(--role-text-tertiary);"));
    const on = ruleOf(".toggle:checked::before");
    assert.ok(on.includes("background-color: var(--role-on-accent-fill);") && on.includes("translate: 1rem 0;"));
    assert.ok(ruleOf(".toggle:checked").includes("background-color: var(--role-accent-fill);"));
  });
  test("an invalid checkbox or radio takes a critical edge, and a disabled control fades", () => {
    // To a browser a radio in a group with none chosen is :indeterminate, which is the one state such a group is
    // invalid in. So only a checkbox may rule that state out.
    const edge = ruleOf('.checkbox[aria-invalid="true"]:not(:checked, :indeterminate),\n  .radio[aria-invalid="true"]:not(:checked),\n  [role="radiogroup"][aria-invalid="true"] .radio:not(:checked)');
    assert.ok(edge.includes("box-shadow: inset 0 0 0 1px var(--role-status-critical);"));
    assert.equal(components.includes(":is(.checkbox, .radio)[aria-invalid"), false, "a radio's invalid edge still rules out :indeterminate");
    assert.ok(components.includes(".checkbox:hover:not(:disabled, :checked, :indeterminate),\n    :is(.radio, .toggle):hover:not(:disabled, :checked) {\n      background-color: var(--role-fill-hover);"), "the hover fill still rules out a radio in a group with none chosen");
    assert.ok(ruleOf(":is(.checkbox, .radio, .toggle):disabled").includes("opacity: 0.6;"));
  });
  test("a choice sets a control beside its words, and steps back with a disabled one", () => {
    const choice = ruleOf(".choice");
    assert.ok(choice.includes("display: inline-flex;") && choice.includes("gap: --spacing(2);") && choice.includes("cursor: pointer;"));
    assert.ok(ruleOf(".choice:has(:disabled)").includes("color: var(--role-text-secondary);"));
    // On the middle of the first line of its words, whatever size they are set in.
    assert.ok(ruleOf(".choice > :is(.checkbox, .radio)").includes("margin-top: calc((1lh - 1rem) / 2);"));
    assert.ok(ruleOf(".choice > .toggle").includes("margin-top: calc((1lh - 1.25rem) / 2);"));
  });
  test("in forced colors the three choice controls are the system's own, and a select keeps an edge and a caret", () => {
    assert.match(forced, /\n    \.checkbox,\n    \.radio,\n    \.toggle \{\n      appearance: auto;/);
    assert.match(forced, /\n    \.checkbox::before,\n    \.radio::before,\n    \.toggle::before \{\n      content: none;/);
    assert.match(forced.slice(0, forced.indexOf("outline: 1px solid CanvasText;")), /\n    \.select,\n/);
    assert.match(forced, /\.select:has\(> select:focus-visible\)[^{]*\{\n      outline: 2px solid Highlight;/);
    // The caret is an icon, which takes the system's text color there by itself. Nothing in this block removes it.
    assert.doesNotMatch(forced, /\.select::after/);
    assert.ok(compile("btn").includes("forced-color-adjust: preserve-parent-color"), "the caret's icon no longer keeps a color in forced colors");
    // Greyed, not faded, as a disabled button is.
    assert.match(forced, /\.select:has\(> select:disabled\),\n    :is\(\.checkbox, \.radio, \.toggle\):disabled,[^{]*\{\n      opacity: 1;/);
    assert.match(forced, /\.select:has\(> select\[aria-invalid="true"\]\) \{\n      outline-width: 2px;/);
    assert.match(forced, /\n    \.choice:has\(:disabled\) \{\n      color: GrayText;/);
    // The system draws a toggle as a box, in the middle of whatever room it has. Square, it starts where its row does.
    assert.match(forced, /\n    \.toggle \{\n      width: 1\.25rem;\n    \}/);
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
    // One literal is allowed: the fallback of a dialog's and a sheet's backdrop, held to the scrim's value below.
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
    // Every state that fills a row, highlighted or chosen, has its destructive counterpart, with the same selectors.
    // A chosen destructive row keeps the danger pairing: the critical colour on the selection tint would not read.
    const filled = (found: { selectors: string[]; body: string }) => /var\(--role-(?:fill-hover|selection)\)/.test(found.body);
    const plain = rulesIn(components).filter((found) => found.selectors.some((selector) => /^\.menu-item(?!-)[^ ]*(?:\[|:hover)/.test(selector))).filter(filled);
    const danger = rulesIn(components).filter((found) => found.selectors.some((selector) => /^\.menu-item-danger[^ ]*(?:\[|:hover)/.test(selector)));
    assert.equal(plain.length, 3, "the plain row's highlighted, hovered and chosen rules were not found");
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
  test("give the backdrop of a dialog and of a sheet a literal to fall back on, the scrim's own dark value", () => {
    // Where ::backdrop inherits no variables the literal is all there is, so it must not drift from the role.
    const scrim = semanticColors.scrim.dark;
    assert.ok(typeof scrim === "object" && "token" in scrim, "the scrim is no longer one colour at an alpha");
    // One rule for both, so there is one literal to keep true.
    const fallbacks = [...components.matchAll(/var\(--role-scrim, oklch\(([\d.]+) ([\d.]+) ([\d.]+) \/ ([\d.]+)\)\)/g)];
    assert.equal(fallbacks.length, 1, "the backdrops have no literal fallback, or more than one");
    const { l, c, h } = readTheme().colors.get(scrim.token)!.oklch;
    assert.deepEqual(fallbacks[0].slice(1).map(Number), [l, c, h, scrim.alpha]);
    assert.match(ruleOf(".dialog::backdrop,\n  .sheet::backdrop"), /background-color: var\(--role-scrim, oklch\(/);
    // And no backdrop names the role bare.
    assert.doesNotMatch(components, /::backdrop \{\s*background-color: var\(--role-scrim\);/);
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

/** The selectors of a list: split at its own commas, and not at those inside an :is() or a :not(), however deep. */
function selectorsOf(list: string): string[] {
  const out: string[] = [];
  let [depth, from] = [0, 0];
  for (let at = 0; at < list.length; at++) {
    if (list[at] === "(") depth += 1;
    else if (list[at] === ")") depth -= 1;
    else if (list[at] === "," && depth === 0) {
      out.push(list.slice(from, at).trim());
      from = at + 1;
    }
  }
  return [...out, list.slice(from).trim()];
}

/** Every innermost rule: its selectors and its declarations. */
const rulesIn = (css: string) => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((match) => ({ selectors: selectorsOf(match[1]), body: match[2] }));

/** A shadow that draws one side alone: a hairline under a list, where a ring is drawn on every side. */
const ONE_SIDE = /box-shadow: inset 0 -1px 0 /;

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
    // A shadow along one side is a hairline, not a ring: the test below gives it back as a border.
    const ringed = rulesIn(outside).filter((rule) => rule.body.includes("box-shadow:") && !ONE_SIDE.test(rule.body)).flatMap((rule) => rule.selectors).filter((selector) => /^\.[\w-]+$/.test(selector));
    assert.ok(ringed.includes(".surface-card") && ringed.includes(".input") && ringed.includes(".btn-outline"), "the ringed classes were not found");
    const outlined = selectorsHaving("outline: 1px solid CanvasText;", "outline-offset: -1px;");
    // A control handed back to the system is drawn by it, edge and all. An outline would frame it twice.
    const systems = selectorsHaving("appearance: auto;");
    assert.deepEqual([...systems], [".checkbox", ".radio", ".toggle"]);
    for (const selector of ringed.filter((found) => !systems.has(found))) assert.ok(outlined.has(selector), `${selector} has a ring and no outline in forced colours`);
    // And it draws no mark of the theme's over the system's own.
    assert.deepEqual([...selectorsHaving("content: none;")], [...systems].map((selector) => `${selector}::before`));
  });
  test("give a hairline drawn as a shadow back as a border", () => {
    // The tab list's line is a shadow so the chosen tab's mark can sit over it. Forced colors drop it.
    const lined = rulesIn(outside).filter((rule) => ONE_SIDE.test(rule.body)).flatMap((rule) => rule.selectors);
    assert.deepEqual(lined, [".tabs"]);
    const bordered = selectorsHaving("border-bottom: 1px solid CanvasText;");
    for (const selector of lined) assert.ok(bordered.has(selector), `${selector} loses its hairline in forced colours`);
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
    // A rule that takes a ring away colours none: a select hands its ring to the wrapper around it.
    const coloured = rulesIn(outside).filter((rule) => /outline(?:-color)?:/.test(rule.body) && !/outline: none;/.test(rule.body)).flatMap((rule) => rule.selectors).filter((selector) => selector.includes(":focus-visible"));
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
    const states = [...new Set(rulesIn(outside).filter((rule) => /background-color: var\(--role-(?:fill-hover|selection|danger-soft-hover|control-raised)\)/.test(rule.body)).flatMap((rule) => rule.selectors).filter((selector) => /^\.(?:menu-item|segmented-item)/.test(selector)).map((selector) => selector.replace(".menu-item-danger", ".menu-item")))];
    assert.ok(states.length >= 4, `only ${states.length} highlight selectors were found`);
    // The row that is the choice made is among them, by all five of its marks.
    assert.ok(states.some((selector) => selector.includes('[aria-checked="true"]') && selector.includes("[data-selected]")), "the chosen row was not found");
    const framed = selectorsHaving('content: "";', "position: absolute;", "inset: 0;", "border: 2px solid Highlight;", "border-radius: inherit;", "pointer-events: none;");
    for (const selector of states) assert.ok(framed.has(`${selector}::after`), `${selector} has no frame in forced colours`);
    const anchored = selectorsHaving("position: relative;");
    assert.ok(anchored.has(".menu-item") && anchored.has(".segmented-item"), "the frame has nothing to sit against");
  });
  test("leave forcing on wherever an app puts content", () => {
    // With forcing off an app's own colours come back. A background utility on a highlighted row once put dark text
    // on a dark fill, and marks inside the row were cleared. Only the dotted rule, which holds nothing, turns it off.
    // A progress holds nothing either: its part that crosses is a gradient, which this mode otherwise takes away.
    assert.deepEqual([...selectorsHaving("forced-color-adjust: none;")].toSorted(), [".dither-rule", ".progress:indeterminate"]);
    // The one thing forced on a row's contents: grey, when the row is disabled.
    for (const rule of having("!important")) assert.match(rule.body, /^\s*color: GrayText !important;\s*$/, `${rule.selectors.join(", ")} overrides what an app set`);
  });
  test("grey out what is disabled, at full opacity", () => {
    // A frame of an animation is no state: a skeleton breathes down to 0.45 and back.
    const faded = rulesIn(outside).filter((rule) => /opacity: 0\.[1-9]/.test(rule.body)).flatMap((rule) => rule.selectors).filter((selector) => !/^(?:from|to|\d+%)$/.test(selector));
    assert.ok(faded.includes(".btn:disabled") && faded.includes('.menu-item[aria-disabled="true"]') && faded.includes(".menu-item:disabled"), "the disabled rules were not found");
    const greyed = selectorsHaving("opacity: 1;", "color: GrayText;");
    for (const selector of faded) assert.ok(greyed.has(selector), `${selector} is faded, not greyed, in forced colours`);
    // What is inside keeps the colour the browser forces, so it is greyed too. A field holds nothing, and neither
    // does a checkbox, a radio or a toggle.
    const within = selectorsHaving("color: GrayText !important;");
    const empty = (found: string) => found.startsWith(".input") || found.startsWith(":is(.checkbox, .radio, .toggle)");
    for (const selector of faded.filter((found) => !empty(found))) assert.ok(within.has(`${selector} *`), `what is inside ${selector} isn't greyed in forced colours`);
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
      for (const word of value.replace(/radial-gradient\(circle,|linear-gradient\(|\d[\w.%-]*|solid|!important|[(),]/g, " ").split(/\s+/).filter(Boolean)) {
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

/** An icon that comes first in its parent: an element whose class list has a name that starts `icon-`. */
const ICON_FIRST = ':is([class^="icon-"], [class*=" icon-"]):first-child';
/** The keyframes of a stylesheet, by name: what is between its braces. */
const framesOf = (name: string): string => components.match(new RegExp(`@keyframes ${name} \\{([\\s\\S]*?)\\n\\}`))?.[1] ?? "";

describe("an alert", () => {
  test("is neutral by itself, and takes the tone beside it: its soft fill, its soft text and its ring", () => {
    const alert = ruleOf(".alert");
    for (const line of [
      "display: grid;",
      "border-radius: var(--radius-lychee);",
      "background-color: var(--tone-soft, var(--role-fill));",
      "box-shadow: inset 0 0 0 1px var(--tone-ring, color-mix(in oklab, var(--role-ring) var(--ring-10), transparent));",
      "color: var(--tone-soft-text, var(--role-text-secondary));",
      "font-family: var(--font-neon), var(--font-fallback);",
      "font-size: 0.875rem;",
    ]) assert.ok(alert.includes(line), line);
  });
  test("with an icon first it has two columns, and everything after the icon lines up with the words", () => {
    assert.ok(ruleOf(`.alert:has(> ${ICON_FIRST})`).includes("grid-template-columns: auto minmax(0, 1fr);"));
    assert.ok(ruleOf(`.alert:has(> ${ICON_FIRST}) > :not(:first-child)`).includes("grid-column: 2;"));
  });
  test("the icon is a mark, so it takes the tone's ink, and sits on the middle of the first line", () => {
    const icon = ruleOf(`.alert > ${ICON_FIRST}`);
    assert.ok(icon.includes("color: var(--tone-ink, currentColor);"));
    // A 16px icon on a 21px line.
    assert.ok(icon.includes("margin-top: 0.15625rem;"));
  });
  test("no rule finds an icon by a class that merely holds the letters", () => {
    // `[class*="icon-"]` is also true of `lexicon-list` and `emoticon-row`.
    assert.doesNotMatch(components, /\[class\*="icon-"\]/);
  });
  test("an action sits under the words at their left edge, and a link takes the alert's own color", () => {
    assert.ok(ruleOf(".alert > :is(button, a, .btn)").includes("justify-self: start;"));
    assert.ok(ruleOf(".alert .link").includes("color: inherit;"));
  });
  test("its first line takes the text color, or the tone's soft text, in the label face", () => {
    const title = ruleOf(".alert-title");
    for (const line of ["color: var(--tone-soft-text, var(--role-text));", "font-family: var(--font-argon), var(--font-fallback);", "font-weight: 500;"]) assert.ok(title.includes(line), line);
  });
  test("keeps an edge in forced colors, and its focus ring", () => {
    const rules = rulesIn(forced);
    assert.ok(rules.some((rule) => rule.selectors.includes(".alert") && rule.body.includes("outline: 1px solid CanvasText;")));
    assert.ok(rules.some((rule) => rule.selectors.includes(".alert:focus-visible") && rule.body.includes("outline: 2px solid Highlight;")));
  });
});

describe("progress and meter", () => {
  test("are one look on the native elements: a 6px track of the plain fill, filled in the accent or a tone's ink", () => {
    const both = ruleOf(".progress,\n  .meter");
    for (const line of ["display: block;", "width: 100%;", "height: 0.375rem;", "appearance: none;", "border: 0;", "border-radius: var(--radius-orb);", "background-color: var(--role-fill);", "color: var(--tone-ink, var(--role-accent));"]) assert.ok(both.includes(line), line);
  });
  test("the track is the element's own fill and nothing else: Firefox paints a gradient of its own under a meter", () => {
    assert.ok(ruleOf(".progress,\n  .meter").includes("background-image: none;"));
  });
  test("the parts inside follow the element's height, so a utility that makes a bar taller fills all of it", () => {
    // Each engine's own sheet makes them as tall as the element. A height written here held the fill at 6px.
    const inner = ruleOf(".progress::-webkit-progress-bar,\n  .meter::-webkit-meter-bar");
    assert.doesNotMatch(inner, /height:/);
    for (const selector of [".progress::-webkit-progress-value", ".progress::-moz-progress-bar,\n  .meter::-moz-meter-bar"]) assert.doesNotMatch(ruleOf(selector), /height:/, selector);
    // Chrome lays a meter's inside out as a grid of three rows and sets the bar in the middle one, half as tall.
    // As a block it stayed half as tall, at the top. As a flex row the bar stretches to the element's height.
    assert.ok(ruleOf(".meter::-webkit-meter-inner-element").includes("display: flex;"));
  });
  test("the filled part takes the element's color, in each engine's own part", () => {
    assert.ok(ruleOf(".progress::-webkit-progress-value").includes("background-color: currentColor;"));
    assert.ok(ruleOf(".progress::-moz-progress-bar,\n  .meter::-moz-meter-bar").includes("background: currentColor;"));
    assert.ok(ruleOf(".meter::-webkit-meter-optimum-value,\n  .meter::-webkit-meter-suboptimum-value,\n  .meter::-webkit-meter-even-less-good-value").includes("background: currentColor;"));
  });
  test("a meter given low, high or optimum takes the three status colors as the browser judges its value", () => {
    assert.ok(ruleOf(".meter:is([low], [high], [optimum])::-webkit-meter-optimum-value").includes("background: var(--role-status-normal);"));
    assert.ok(ruleOf(".meter::-webkit-meter-suboptimum-value").includes("background: var(--role-status-warning);"));
    assert.ok(ruleOf(".meter::-webkit-meter-even-less-good-value").includes("background: var(--role-status-critical);"));
    assert.ok(ruleOf(".meter:is([low], [high], [optimum]):-moz-meter-optimum::-moz-meter-bar").includes("background: var(--role-status-normal);"));
    assert.ok(ruleOf(".meter:-moz-meter-sub-optimum::-moz-meter-bar").includes("background: var(--role-status-warning);"));
    assert.ok(ruleOf(".meter:-moz-meter-sub-sub-optimum::-moz-meter-bar").includes("background: var(--role-status-critical);"));
  });
  test("a progress with no value has a part that crosses its track, and holds still for someone who asked for less motion", () => {
    const some = ruleOf(".progress:indeterminate");
    // Its ends fade over the bar's own height, which reads as round inside a round track. Cut square, it did not.
    for (const line of ["background-image: linear-gradient(90deg, transparent, currentColor 0.375rem, currentColor calc(100% - 0.375rem), transparent);", "background-size: 38% 100%;", "background-repeat: no-repeat;"]) assert.ok(some.includes(line), line);
    assert.doesNotMatch(some, /animation/);
    assert.ok(insideQuery("prefers-reduced-motion: no-preference", ".progress:indeterminate"));
    assert.match(components, /\.progress:indeterminate \{\s*animation: bruhs-cross 1\.2s var\(--ease-standard\) infinite;/);
    assert.match(framesOf("bruhs-cross"), /from \{\s*background-position: -80% 0;\s*\}\s*to \{\s*background-position: 180% 0;\s*\}/);
  });
  test("no rule lists one engine's parts beside another's, which would void the rule in both", () => {
    // A browser drops a whole rule when it does not know one selector of its list.
    for (const rule of rulesIn(components)) {
      const engines = new Set(rule.selectors.flatMap((selector) => selector.match(/:-(?:webkit|moz)-/g) ?? []));
      assert.ok(engines.size <= 1, rule.selectors.join(", "));
    }
  });
  test("in forced colors a bar keeps an edge, and every part that is filled outside names the system's highlight", () => {
    const rules = rulesIn(forced);
    for (const selector of [".progress", ".meter"]) assert.ok(rules.some((rule) => rule.selectors.includes(selector) && rule.body.includes("outline: 1px solid CanvasText;")), `${selector} has no edge`);
    // A fill is the canvas color there. Chrome draws a meter's fill itself and no progress at all.
    const outside = components.slice(0, components.indexOf("@media (forced-colors: active) {"));
    const filled = rulesIn(outside).filter((rule) => rule.selectors.some((selector) => /::-(?:webkit|moz)-(?:progress|meter)/.test(selector)) && /background(?:-color)?: (?:currentColor|var\(--role-status)/.test(rule.body)).flatMap((rule) => rule.selectors);
    assert.ok(filled.length >= 10, `${filled.length} filled parts were found`);
    const named = new Set(rules.filter((rule) => rule.body.includes("background-color: Highlight;")).flatMap((rule) => rule.selectors));
    for (const selector of filled) assert.ok(named.has(selector), `${selector} is the canvas in forced colors`);
  });
  test("in forced colors the part that crosses is the highlight too, with forcing off on an element that holds nothing", () => {
    const some = rulesIn(forced).find((rule) => rule.selectors.includes(".progress:indeterminate"))?.body ?? "";
    for (const line of ["forced-color-adjust: none;", "background-color: Canvas;", "background-image: linear-gradient(Highlight, Highlight);"]) assert.ok(some.includes(line), line);
  });
  test("a filling bar eases to its new length only for someone who has not asked for less motion", () => {
    assert.doesNotMatch(ruleOf(".progress::-webkit-progress-value"), /transition/);
    assert.ok(insideQuery("prefers-reduced-motion: no-preference", ".progress::-webkit-progress-value"));
  });
});

describe("a skeleton", () => {
  test("is a block in the hover fill, sized by utilities", () => {
    const skeleton = ruleOf(".skeleton");
    for (const line of ["display: block;", "border-radius: var(--radius-seed);", "background-color: var(--role-fill-hover);"]) assert.ok(skeleton.includes(line), line);
    assert.doesNotMatch(skeleton, /width|height|animation/);
  });
  test("breathes one second each way, and holds still for someone who asked for less motion", () => {
    assert.ok(insideQuery("prefers-reduced-motion: no-preference", ".skeleton"));
    assert.match(components, /\.skeleton \{\s*animation: bruhs-breathe 1s ease-in-out infinite alternate;/);
    assert.match(framesOf("bruhs-breathe"), /from \{\s*opacity: 0\.45;\s*\}/);
  });
  test("its keyframes and the bar's close the file, after the layer", () => {
    for (const name of ["bruhs-breathe", "bruhs-cross"]) assert.ok(components.indexOf(`@keyframes ${name}`) > components.indexOf("@media (forced-colors: active) {"), name);
  });
  test("keeps an edge in forced colors, where a fill alone is the canvas", () => {
    assert.ok(rulesIn(forced).some((rule) => rule.selectors.includes(".skeleton") && rule.body.includes("outline: 1px solid CanvasText;")));
  });
});

/** The rule that strengthens a badge in a row: one list of selectors, for a menu's row and a table's. */
const BADGE_IN_ROW = '.menu-item .badge,\n  table.table-hover tbody .badge,\n  table.table tr[aria-selected="true"] .badge';

/** The body of an `@supports` block of the stylesheet, by what it asks. */
const supporting = (query: string): string => block(components, `@supports (${query})`)?.body ?? "";
/** Whether everything in a block sits inside one query for motion that is wanted. */
const allInsideMotion = (body: string): boolean => {
  const inner = block(body, "@media (prefers-reduced-motion: no-preference)");
  return Boolean(inner) && body.replace(inner?.body ?? "", "").replace("@media (prefers-reduced-motion: no-preference) {}", "").trim() === "";
};

describe("a sheet", () => {
  test("is a dialog at the foot of the window, as wide as it, with its top corners rounded", () => {
    const sheet = ruleOf(".sheet");
    for (const line of [
      "width: 100%;",
      "max-width: none;",
      "margin: auto 0 0;",
      "padding: 0 0 env(safe-area-inset-bottom);",
      "border: 0;",
      "border-radius: var(--radius-mango) var(--radius-mango) 0 0;",
      "background-color: var(--role-surface-modal);",
      "box-shadow: inset 0 0 0 1px color-mix(in oklab, var(--role-ring) var(--ring-20), transparent);",
      "color: var(--role-text);",
    ]) assert.ok(sheet.includes(line), line);
  });
  test("is never taller than the window, so its top stays in reach and what it holds scrolls", () => {
    // The site's own had no ceiling, and held its contents to 85% of the window itself.
    assert.ok(ruleOf(".sheet").includes("max-height: calc(100dvh - --spacing(8));"));
    assert.doesNotMatch(ruleOf(".sheet"), /max-height: none/);
  });
  test("rises into place and sinks away, only for someone who has not asked for less motion", () => {
    assert.doesNotMatch(ruleOf(".sheet"), /transition|translate/);
    for (const selector of [".sheet", ".sheet:not([open])"]) assert.ok(insideQuery("prefers-reduced-motion: no-preference", selector), selector);
    assert.match(components, /\.sheet \{\s*transition-property: translate, display, overlay;\s*transition-duration: var\(--duration-standard\);\s*transition-timing-function: var\(--ease-entrance\);\s*transition-behavior: allow-discrete;/);
    assert.match(components, /\.sheet:not\(\[open\]\) \{\s*translate: 0 100%;\s*transition-timing-function: var\(--ease-exit\);/);
    assert.match(components, /@starting-style \{\s*\.sheet\[open\] \{\s*translate: 0 100%;/);
  });
  test("points what scrolls inside it at the raised scroll thumb, as a dialog does", () => {
    // It is the modal surface, where the plain thumb is under 3:1 in dark, and what a sheet holds scrolls.
    const raised = rulesIn(components).find((rule) => rule.body.includes("--role-scrollbar: var(--role-scrollbar-raised);") && rule.selectors.includes(".dialog"));
    assert.ok(raised?.selectors.includes(".sheet"), "a sheet keeps the plain scroll thumb");
  });
  test("keeps an edge in forced colors, and its focus ring", () => {
    const rules = rulesIn(forced);
    assert.ok(rules.some((rule) => rule.selectors.includes(".sheet") && rule.body.includes("outline: 1px solid CanvasText;")));
    assert.ok(rules.some((rule) => rule.selectors.includes(".sheet:focus-visible") && rule.body.includes("outline: 2px solid Highlight;")));
  });
});

describe("a toast", () => {
  /** Every declaration of every rule that starts from the toast. */
  const toastRules = (): string => rulesIn(components).filter((rule) => rule.selectors.some((selector) => /^\.toast(?![\w-])/.test(selector))).map((rule) => rule.body).join("\n");

  test("the corner toasts stack in is fixed at the bottom right, above the page, and takes no press itself", () => {
    const toaster = ruleOf(".toaster");
    for (const line of ["position: fixed;", "inset: auto --spacing(4) calc(--spacing(4) + env(safe-area-inset-bottom)) auto;", "z-index: var(--z-toast);", "display: flex;", "width: min(24rem, 100% - --spacing(8));", "flex-direction: column;", "align-items: flex-end;", "gap: --spacing(2);", "pointer-events: none;"]) assert.ok(toaster.includes(line), line);
  });
  test("the corner may be a popover, which sits above an open dialog: it takes none of the box a browser gives one", () => {
    const toaster = ruleOf(".toaster");
    for (const line of ["margin: 0;", "padding: 0;", "border: 0;", "overflow: visible;", "background-color: transparent;"]) assert.ok(toaster.includes(line), line);
  });
  test("on a phone the corner is the whole foot of the window", () => {
    assert.ok(insideQuery("width < 40rem", ".toaster"));
    assert.match(components, /@media \(width < 40rem\) \{\s*\.toaster \{\s*left: --spacing\(4\);\s*width: auto;\s*align-items: stretch;/);
  });
  test("a toast is a floating surface, whole: the page would show through a tint", () => {
    const toast = ruleOf(".toast");
    for (const line of [
      "display: flex;",
      "min-height: 2.5rem;",
      "align-items: center;",
      "border-radius: var(--radius-lychee);",
      "background-color: var(--role-surface-floating);",
      "box-shadow: inset 0 0 0 1px color-mix(in oklab, var(--role-ring) var(--ring-15), transparent);",
      "color: var(--role-text);",
      "font-family: var(--font-neon), var(--font-fallback);",
      "font-size: 0.875rem;",
      "pointer-events: auto;",
    ]) assert.ok(toast.includes(line), line);
  });
  test("only its icon takes the tone, in the ink", () => {
    assert.ok(ruleOf(`.toast > ${ICON_FIRST}`).includes("color: var(--tone-ink, var(--role-text-secondary));"));
    assert.deepEqual([...new Set(toastRules().match(/--tone-[a-z-]+/g))], ["--tone-ink"]);
  });
  test("its words take the room there is, and its right edge is as far from them as its left when no action ends it", () => {
    const words = ruleOf(".toast > p");
    assert.ok(words.includes("min-width: 0;") && words.includes("flex: 1;"));
    assert.ok(ruleOf(".toast").includes("padding: --spacing(1.5) --spacing(1.5) --spacing(1.5) --spacing(3);"));
    assert.ok(ruleOf(".toast:not(:has(> :is(button, a, form):last-child))").includes("padding-right: --spacing(3);"));
  });
  test("a button with nothing in it is the toast's close button, and the class draws its cross", () => {
    // The script makes that button. A class the script named would have no rule in an app whose Tailwind never read it.
    const cross = ruleOf(".toast > button:empty::before");
    assert.ok(cross.includes("@apply icon-x;") && cross.includes('content: "";'), cross);
  });
  test("it rises in and sinks out only for someone who has not asked for less motion", () => {
    assert.doesNotMatch(ruleOf(".toast"), /animation|--motion/);
    for (const selector of [".toast", ".toast[data-leaving]"]) assert.ok(insideQuery("prefers-reduced-motion: no-preference", selector), selector);
  });
  test("its entrance leaves nothing behind once it has ended, and its leaving holds", () => {
    // Filled forwards, an entrance stays in effect, and anything fixed inside the toast is then placed against it.
    assert.match(components, /\.toast \{\s*--motion-y: var\(--motion-distance\);\s*animation: bruhs-in var\(--duration-standard\) var\(--ease-entrance\) backwards;/);
    assert.match(components, /\.toast\[data-leaving\] \{\s*animation: bruhs-out var\(--duration-fast\) var\(--ease-exit\) both;/);
    // The keyframes are the named animations', in the stylesheet without the components.
    for (const name of ["bruhs-in", "bruhs-out"]) assert.match(base, new RegExp(`@keyframes ${name} \\{`), name);
  });
  test("keeps an edge in forced colors, and its focus ring", () => {
    const rules = rulesIn(forced);
    assert.ok(rules.some((rule) => rule.selectors.includes(".toast") && rule.body.includes("outline: 1px solid CanvasText;")));
    assert.ok(rules.some((rule) => rule.selectors.includes(".toast:focus-visible") && rule.body.includes("outline: 2px solid Highlight;")));
  });
});

describe("a command palette", () => {
  test("goes beside dialog and after it: wider, near the top of the window, with no padding of its own", () => {
    const palette = ruleOf(".palette");
    for (const line of ["width: min(40rem, 100% - --spacing(8));", "margin-top: --spacing(24);", "margin-bottom: auto;", "padding: 0;", "overflow: hidden;"]) assert.ok(palette.includes(line), line);
    assert.ok(components.indexOf("\n  .palette {") > components.indexOf("\n  .dialog {"), "the dialog's own width and padding come after the palette's and win");
    // A closed dialog stays closed: only an open one is laid out.
    assert.doesNotMatch(palette, /display:/);
  });
  test("it is a column no taller than the window less 8rem, and 34rem at most, open and while it closes", () => {
    // Only `display` waits on `[open]`. A dialog stays drawn while it fades out, after `[open]` has gone: with the
    // column on `[open]` too, the palette fell into a row for those frames.
    const palette = ruleOf(".palette");
    for (const line of ["max-height: min(34rem, 100dvh - --spacing(32));", "flex-direction: column;"]) assert.ok(palette.includes(line), line);
    assert.equal(ruleOf(".palette[open]").replace(/\s+/g, " ").trim(), ".palette[open] { display: flex;");
  });
  test("on a phone it sits near the top, clear of the keyboard", () => {
    assert.match(components, /@media \(width < 40rem\) \{\s*\.palette \{\s*margin-top: --spacing\(4\);/);
  });
  test("its field is 52px tall on a hairline, set in type a phone does not zoom for, with no ring of its own", () => {
    const field = ruleOf(".palette-field");
    for (const line of ["display: flex;", "height: 3.25rem;", "flex-shrink: 0;", "border-bottom: 1px solid var(--role-hairline);", "color: var(--role-text-tertiary);"]) assert.ok(field.includes(line), line);
    const input = ruleOf(".palette-field > input");
    for (const line of ["min-width: 0;", "flex: 1;", "background-color: transparent;", "color: var(--role-text);", "font-size: 1rem;"]) assert.ok(input.includes(line), line);
    assert.ok(ruleOf(".palette-field > input::placeholder").includes("color: var(--role-text-tertiary);"));
    // Focus never leaves the field while the palette is open: the caret says where it is.
    assert.ok(ruleOf(".palette-field > input:focus-visible").includes("outline: none;"));
  });
  test("its list scrolls, and its rows are 40px with a mouse and 44px under a finger", () => {
    const list = ruleOf(".palette-list");
    for (const line of ["min-height: 0;", "flex: 1;", "overflow-y: auto;", "padding: --spacing(2);"]) assert.ok(list.includes(line), line);
    const row = ruleOf(".palette-list .menu-item");
    for (const line of ["min-height: 2.5rem;", "gap: --spacing(3);", "padding-inline: --spacing(3);", "scroll-margin-block: --spacing(2);"]) assert.ok(row.includes(line), line);
    // More specific than the row's own rule for a finger, so it is said again there.
    assert.ok(coarseRule(".palette-list .menu-item").includes("min-height: 2.75rem;"));
  });
  test("an empty list and an empty status line take no room", () => {
    assert.ok(ruleOf(".palette-list:empty,\n  .palette-status:empty").includes("display: none;"));
  });
  test("a group's name is the small label type in the tertiary color, and the status line the small body type", () => {
    const heading = ruleOf(".palette-heading");
    for (const line of ["color: var(--role-text-tertiary);", "font-family: var(--font-argon), var(--font-fallback);", "font-size: 0.75rem;", "font-weight: 500;"]) assert.ok(heading.includes(line), line);
    const status = ruleOf(".palette-status");
    for (const line of ["color: var(--role-text-secondary);", "font-family: var(--font-neon), var(--font-fallback);", "font-size: 0.875rem;"]) assert.ok(status.includes(line), line);
  });
  test("the keys that work in it show only where there is a keyboard to press", () => {
    assert.ok(ruleOf(".palette-keys").includes("display: none;"));
    assert.ok(insideQuery("pointer: fine", ".palette-keys"));
    assert.match(components, /@media \(pointer: fine\) \{\s*\.palette-keys \{\s*display: flex;/);
  });
});

describe("polish that newer browsers add", () => {
  const PRESSED = '.segmented-item:is([aria-pressed="true"], [aria-selected="true"], [aria-checked="true"])';

  test("the chosen tab's mark and a segmented control's raised part slide, where a browser can tie one thing to another and motion is wanted", () => {
    const body = supporting("anchor-scope: --bruhs-on");
    assert.ok(body, "the stylesheet asks for no anchor support");
    assert.ok(allInsideMotion(body), "a sliding mark is written for someone who asked for less motion");
    for (const text of [
      ".tabs,\n      .segmented {\n        anchor-scope: --bruhs-on;",
      "anchor-name: --bruhs-on;",
      "left: anchor(--bruhs-on left);",
      "right: anchor(--bruhs-on right);",
      "transition-property: left, right;",
      "top: anchor(--bruhs-on top);",
      "bottom: anchor(--bruhs-on bottom);",
      "transition-property: top, right, bottom, left;",
      "border-bottom: 2px solid var(--role-accent);",
      "background-color: var(--role-control-raised);",
      "transition-duration: var(--duration-standard);",
    ]) assert.ok(body.includes(text), text);
  });
  test("where the mark slides, the tab and the item give up their own, and only where one is chosen", () => {
    const body = supporting("anchor-scope: --bruhs-on");
    // A list with no chosen tab has no anchor: its tabs keep whatever they had.
    assert.ok(body.includes(`.tabs:has(> ${CHOSEN_TAB}) > .tab::after {\n        content: none;`), "a tab keeps its own mark under the sliding one");
    assert.ok(body.includes(`.segmented:has(> ${PRESSED}) > ${PRESSED} {\n        background-color: transparent;\n        box-shadow: none;`), "an item keeps its own raised look under the sliding one");
    assert.ok(body.includes(`.tabs:has(> ${CHOSEN_TAB})::after {`) && body.includes(`.segmented:has(> ${PRESSED})::before {`));
  });
  test("nothing of it is written outside that question, so a browser that can't anchor draws the mark on the item, as before", () => {
    const outside = components.replace(`@supports (anchor-scope: --bruhs-on) {${supporting("anchor-scope: --bruhs-on")}}`, "");
    assert.ok(outside.length < components.length - 500, "the block was not found whole");
    assert.doesNotMatch(outside, /anchor-name|anchor-scope: |anchor\(/);
    assert.doesNotMatch(outside.slice(0, outside.indexOf("@media (forced-colors: active) {")), /\.tabs[^{]*::after|\.segmented[^{]*::before/);
  });
  test("in forced colors the sliding mark is the system's highlight too", () => {
    assert.ok(rulesIn(forced).some((rule) => rule.selectors.includes(".tabs::after") && rule.body.includes("border-bottom-color: Highlight;")));
  });
  test("a popover opens under the button that opened it and flips near an edge, where a browser can place one thing by another", () => {
    const body = supporting("position-area: block-end");
    assert.ok(body, "the stylesheet asks for no way to place a popover");
    for (const text of [".popover:popover-open {", "inset: auto;", "margin: --spacing(1) 0;", "position-area: block-end span-inline-end;", "position-try-fallbacks: flip-block, flip-inline, flip-block flip-inline;"]) assert.ok(body.includes(text), text);
    assert.doesNotMatch(components.replace(`@supports (position-area: block-end) {${body}}`, ""), /position-area: [a-z]|position-try/);
  });
  test("a disclosure eases open and shut, where a browser can size to auto and motion is wanted", () => {
    const body = supporting("interpolate-size: allow-keywords");
    assert.ok(body, "the stylesheet asks for no way to ease to a size");
    assert.ok(allInsideMotion(body), "a disclosure eases for someone who asked for less motion");
    for (const text of [".disclosure {\n        interpolate-size: allow-keywords;", ".disclosure::details-content {", "block-size: 0;", "overflow: clip;", "block-size var(--duration-standard) var(--ease-standard)", "content-visibility var(--duration-standard) allow-discrete", ".disclosure[open]::details-content {\n        block-size: auto;"]) assert.ok(body.includes(text), text);
    assert.doesNotMatch(components.replace(`@supports (interpolate-size: allow-keywords) {${body}}`, ""), /::details-content|interpolate-size/);
  });
  test("the three sit after the classes they polish and before the block for a finger", () => {
    for (const query of ["anchor-scope: --bruhs-on", "position-area: block-end", "interpolate-size: allow-keywords"]) {
      const at = components.indexOf(`@supports (${query}) {`);
      assert.ok(at > components.indexOf("\n  table.table {") && at < components.indexOf("@media (pointer: coarse) {"), query);
    }
  });
});

describe("a table", () => {
  const tableRules = rulesIn(components).filter((rule) => rule.selectors.some((selector) => /\.table(?![\w])/.test(selector)));

  test("every rule of the class starts from the element, since Tailwind has a utility by the same name", () => {
    // `display: table` on a div carries the class too, and must draw no table.
    assert.ok(tableRules.length >= 12, `${tableRules.length} rules name the table`);
    for (const selector of tableRules.flatMap((rule) => rule.selectors).filter((found) => /\.table(?![\w])/.test(found))) assert.match(selector, /^table\.table(?:-hover|-compact)?(?![\w-])/, selector);
  });
  test("is the small body type, as wide as its box, with headings in the small label type", () => {
    const table = ruleOf("table.table");
    for (const line of ["width: 100%;", "border-collapse: collapse;", "color: var(--role-text);", "font-family: var(--font-neon), var(--font-fallback);", "font-size: 0.875rem;", "text-align: left;"]) assert.ok(table.includes(line), line);
    // A caption starts where the cells' words do.
    assert.ok(ruleOf("table.table caption").includes("padding: 0 --spacing(3) --spacing(2);"));
    const heading = ruleOf("table.table th");
    for (const line of ["color: var(--role-text-secondary);", "font-family: var(--font-argon), var(--font-fallback);", "font-size: 0.75rem;", "font-weight: 500;", "white-space: nowrap;", "border-bottom: 1px solid var(--role-hairline);"]) assert.ok(heading.includes(line), line);
  });
  test("sets its rows on hairlines, with no stripes and none under the last", () => {
    assert.ok(ruleOf("table.table :is(td, tbody th)").includes("border-bottom: 1px solid color-mix(in oklab, var(--role-ring) var(--ring-5), transparent);"));
    assert.ok(ruleOf("table.table tbody tr:last-child :is(td, th)").includes("border-bottom: 0;"));
    for (const rule of tableRules) assert.doesNotMatch(rule.selectors.join(","), /nth-child/, "a table rule stripes its rows");
    const foot = ruleOf("table.table tfoot td");
    assert.ok(foot.includes("border-top: 1px solid var(--role-hairline);") && foot.includes("font-weight: 500;"));
  });
  test("the dense table tightens its cells", () => {
    assert.ok(ruleOf("table.table-compact :is(td, tbody th)").includes("padding-block: --spacing(1.5);"));
  });
  test("a row's own heading reads as the row's first cell, at medium weight, and not as a column's heading", () => {
    // <th scope="row"> is how a table names its rows. Left to the heading's rule it was 12px, gray and unwrapped.
    const row = ruleOf("table.table tbody th");
    for (const line of ["color: inherit;", "font-family: var(--font-neon), var(--font-fallback);", "font-size: inherit;", "font-weight: 500;", "letter-spacing: normal;", "white-space: normal;"]) assert.ok(row.includes(line), line);
    assert.ok(ruleOf("table.table :is(td, tbody th)").includes("padding: --spacing(2.5) --spacing(3);"));
  });
  test("a heading that sorts draws the theme's own arrows from aria-sort", () => {
    const button = ruleOf("table.table th > button");
    for (const line of ["display: inline-flex;", "color: inherit;", "font: inherit;", "letter-spacing: inherit;", "cursor: pointer;"]) assert.ok(button.includes(line), line);
    // Off the line's baseline: a flex box takes its own from its first part, which is the arrow in a column set right.
    assert.ok(button.includes("vertical-align: top;"));
    // Both ways, quietly, until the heading says which.
    const both = ruleOf("table.table th > button::after");
    for (const line of ["@apply icon-caret-up-down;", 'content: "";', "color: var(--role-text-tertiary);"]) assert.ok(both.includes(line), line);
    assert.ok(ruleOf('table.table th:is([aria-sort="ascending"], [aria-sort="descending"])').includes("color: var(--role-text);"));
    const up = ruleOf('table.table th[aria-sort="ascending"] > button::after');
    assert.ok(up.includes("@apply icon-arrow-up;") && up.includes("color: inherit;"), up);
    const down = ruleOf('table.table th[aria-sort="descending"] > button::after');
    assert.ok(down.includes("@apply icon-arrow-down;") && down.includes("color: inherit;"), down);
  });
  test("a right-aligned heading puts its arrow before its words, so the words end where the numbers do", () => {
    // By the utility on the heading, read as an attribute: a class selector would make `text-right` a class of the theme's.
    assert.ok(ruleOf('table.table th:is([class~="text-right"], [class~="text-end"]) > button').includes("flex-direction: row-reverse;"));
    assert.doesNotMatch(components, /\.text-(?:right|end)/);
  });
  test("a chosen row takes the selection tint, and a row under the pointer the plain fill where the table asks for it", () => {
    assert.ok(ruleOf('table.table tbody tr[aria-selected="true"]').includes("background-color: var(--role-selection);"));
    assert.ok(insideQuery("hover: hover", 'table.table-hover tbody tr:hover:not([aria-selected="true"])'), "a row's hover is not kept to a pointer that hovers");
    assert.match(components, /table\.table-hover tbody tr:hover:not\(\[aria-selected="true"\]\) \{\s*background-color: var\(--role-fill-hover\);/);
  });
  test("a badge in a row that can be lit or chosen takes the stronger of its colors, as in a menu's row", () => {
    assert.ok(ruleOf(BADGE_IN_ROW).includes("color: var(--tone-soft-text, var(--role-text));"));
  });
  test("comes after long text, so a table that carries the class keeps the class's look there", () => {
    // `.prose table` is as specific as `table.table`: the later one wins.
    assert.ok(components.indexOf("\n  table.table {") > components.indexOf("\n  .prose table {"), "long text's table rule comes after the class's");
    assert.ok(components.indexOf("\n  table.table {") < components.indexOf("@media (pointer: coarse) {"));
  });
  test("under a finger a heading's button takes room 44px tall that draws nothing, as a button does", () => {
    assert.ok(ruleOf("table.table th > button").includes("position: relative;"));
    const room = coarseRule("table.table th > button::before");
    for (const line of ['content: "";', "position: absolute;", "top: 50%;", "left: 0;", "width: 100%;", "height: max(100%, 2.75rem);", "translate: 0 -50%;"]) assert.ok(room.includes(line), line);
    assert.equal(components.replace(coarseBlock, "").includes("table.table th > button::before"), false, "a mouse meets the room too");
  });
  test("in forced colors the chosen row is framed in the system's highlight", () => {
    assert.ok(rulesIn(forced).some((rule) => rule.selectors.includes('table.table tbody tr[aria-selected="true"]') && rule.body.includes("outline: 2px solid Highlight;") && rule.body.includes("outline-offset: -2px;")), "a chosen row is told by its tint alone");
  });
});

describe("a badge inside a row", () => {
  test("takes the stronger of its two colors, which reads on the row's fill", () => {
    // Secondary text on a neutral badge is 4.17:1 inside a chosen row, and a tone's ink 3.27:1. The token check
    // holds the soft text and the primary text there.
    assert.ok(ruleOf(BADGE_IN_ROW).includes("color: var(--tone-soft-text, var(--role-text));"));
    assert.ok(components.indexOf("\n  .menu-item .badge,") > components.indexOf("\n  .badge-outline {"), "the rule sits above the badge's own and loses to it");
  });
});

describe("a row in a menu", () => {
  const CHOSEN = '.menu-item:is([aria-selected="true"], [aria-pressed="true"], [aria-checked="true"], [aria-current]:not([aria-current="false"]), [data-selected]:not([data-selected="false"]))';
  const HOVERED = '.menu-item:hover:not(:disabled, [aria-disabled="true"])';
  test("takes the selection tint when it is the choice made, by any of five marks", () => {
    const chosen = ruleOf(CHOSEN);
    assert.ok(chosen.includes("background-color: var(--role-selection);") && chosen.includes("color: var(--role-text);"));
  });
  test("is not chosen by an attribute that says false, as a library writes on every row", () => {
    // cmdk writes data-selected="false" and React writes a boolean out as a word.
    assert.ok(CHOSEN.includes('[data-selected]:not([data-selected="false"])') && CHOSEN.includes('[aria-current]:not([aria-current="false"])'));
    for (const name of ["aria-selected", "aria-pressed", "aria-checked"]) assert.ok(CHOSEN.includes(`[${name}="true"]`), name);
  });
  test("takes the plain fill under the pointer or the arrow keys", () => {
    assert.ok(ruleOf(".menu-item[data-highlighted]").includes("background-color: var(--role-fill-hover);"));
    assert.ok(components.includes(`@media (hover: hover) {\n    ${HOVERED} {\n      background-color: var(--role-fill-hover);`));
  });
  test("keeps its tint under the pointer: the chosen rule is as specific as the hovered one, and comes after it", () => {
    assert.ok(components.indexOf(`${CHOSEN} {`) > components.indexOf(`${HOVERED} {`));
    assert.ok(components.indexOf(`${CHOSEN} {`) > components.indexOf(".menu-item[data-highlighted] {"));
  });
  test("looks disabled as a disabled button too, and takes no fill under the pointer then", () => {
    const off = ruleOf('.menu-item:disabled,\n  .menu-item[aria-disabled="true"]');
    assert.ok(off.includes("opacity: 0.5;") && off.includes("cursor: not-allowed;"));
    assert.ok(HOVERED.includes(":not(:disabled,"));
  });
});

describe("under a finger", () => {
  const found = block(components, "@media (pointer: coarse)");
  const coarse = found?.body ?? "";
  const rule = (selector: string): string => {
    const at = coarse.indexOf(`\n    ${selector} {\n`);
    assert.ok(at >= 0, `nothing sizes ${selector} for a coarse pointer`);
    return coarse.slice(at, coarse.indexOf("\n    }", at));
  };
  const holds = (selector: string, ...lines: string[]) => {
    for (const line of lines) assert.ok(rule(selector).includes(line), `${selector}: ${line}`);
  };

  test("the theme sizes its controls in one block, after the rules it changes and before forced colors", () => {
    assert.ok(found, "components.css has no block for a coarse pointer");
    assert.equal(components.match(/@media \(pointer: coarse\)/g)?.length, 1);
    const at = components.indexOf("@media (pointer: coarse) {");
    assert.ok(at > components.indexOf("\n  .prose "), "the block sits above rules it must win over");
    assert.ok(at < components.indexOf("@media (forced-colors: active) {"));
  });
  test("a button keeps its look and takes a target 44px tall, and an icon button keeps its 48px square", () => {
    holds(".btn::after", 'content: "";', "position: absolute;", "top: 50%;", "left: 0;", "width: 100%;", "height: max(100%, 2.75rem);", "translate: 0 -50%;");
    holds(".btn-icon::after", "left: 50%;", "width: max(100%, 3rem);", "height: max(100%, 3rem);", "translate: -50% -50%;");
    // Nothing a mouse meets: outside the block a button has no such part.
    assert.equal(components.replace(coarse, "").includes(".btn::after"), false);
    assert.equal(components.replace(coarse, "").includes(".btn-icon::after"), false);
  });
  test("a field is 44px tall, and a small one is set in type a phone does not zoom for", () => {
    holds(".input,\n    .select > select", "min-height: 2.75rem;");
    holds(".input-sm,\n    .select-sm > select", "font-size: 1rem;", "line-height: 1.6;");
  });
  test("a row in a stack grows to 44px", () => {
    holds(".menu-item", "min-height: 2.75rem;");
    holds(".segmented-item", "min-width: 2.75rem;", "min-height: 2.75rem;", "justify-content: center;");
    // A choice keeps its control on its first line, so the room goes above and below its words.
    holds(".choice", "padding-block: calc((2.75rem - 1lh) / 2);");
    // With no words, as in a table's row, a 20px box makes a line half a pixel short of the words' own.
    holds(".choice", "min-height: 2.75rem;");
  });
  test("a checkbox and a radio are 20px, and a toggle 44 by 24", () => {
    holds(".checkbox,\n    .radio", "width: 1.25rem;", "height: 1.25rem;");
    holds(".toggle", "width: 2.75rem;", "height: 1.5rem;");
    holds(".toggle::before", "width: 1.25rem;", "height: 1.25rem;");
    holds(".toggle:checked::before", "translate: 1.25rem 0;");
    holds(".choice > :is(.checkbox, .radio)", "margin-top: calc((1lh - 1.25rem) / 2);");
    holds(".choice > .toggle", "margin-top: calc((1lh - 1.5rem) / 2);");
  });
  test("a choice control takes no room it does not draw: its row is the room", () => {
    // Room around a 20px box reaches 12px past it on every side, and over the box above it in a stack of them.
    assert.doesNotMatch(coarse, /\.(?:checkbox|radio|toggle)::after/);
    assert.equal(ruleOf(".checkbox,\n  .radio").includes("position: relative;"), false);
  });
  test("a choice is the whole row under a finger, where with a mouse it ends at its words", () => {
    assert.ok(ruleOf(".choice").includes("width: fit-content;"));
    holds(".choice", "width: auto;");
  });
});

/** The block for a coarse pointer, and a rule inside it by its whole selector. */
const coarseBlock = block(components, "@media (pointer: coarse)")?.body ?? "";
const coarseRule = (selector: string): string => {
  const at = coarseBlock.indexOf(`\n    ${selector} {\n`);
  assert.ok(at >= 0, `nothing sizes ${selector} for a coarse pointer`);
  return coarseBlock.slice(at, coarseBlock.indexOf("\n    }", at));
};
/** Whether a rule sits inside a media query's block, anywhere in the stylesheet. */
const insideQuery = (query: string, selector: string): boolean => {
  for (let rest = components, found = block(rest, `@media (${query})`); found; found = block(rest, `@media (${query})`)) {
    if (found.body.includes(`${selector} {`)) return true;
    rest = rest.slice(found.end);
  }
  return false;
};
const CHOSEN_TAB = '.tab:is([aria-selected="true"], [aria-current]:not([aria-current="false"]))';

describe("tabs", () => {
  test("the list is a row on a hairline that scrolls sideways, with no scrollbar drawn", () => {
    const tabs = ruleOf(".tabs");
    for (const line of ["display: flex;", "overflow-x: auto;", "box-shadow: inset 0 -1px 0 var(--role-hairline);", "scrollbar-width: none;"]) assert.ok(tabs.includes(line), line);
    assert.ok(ruleOf(".tabs::-webkit-scrollbar").includes("display: none;"));
  });
  test("a tab is the label type in the secondary color, and never wraps or shrinks", () => {
    const tab = ruleOf(".tab");
    for (const line of ["color: var(--role-text-secondary);", "font-family: var(--font-argon), var(--font-fallback);", "font-size: 0.875rem;", "font-weight: 500;", "white-space: nowrap;", "flex-shrink: 0;", "text-decoration: none;"]) assert.ok(tab.includes(line), line);
  });
  test("the chosen tab takes the text color and a 2px mark in the accent, by aria-selected or by aria-current", () => {
    assert.ok(ruleOf(CHOSEN_TAB).includes("color: var(--role-text);"));
    const mark = ruleOf(`${CHOSEN_TAB}::after`);
    // A border, which forced colors keep.
    for (const line of ['content: "";', "position: absolute;", "bottom: 0;", "border-bottom: 2px solid var(--role-accent);"]) assert.ok(mark.includes(line), line);
  });
  test("the mark is a color the token check holds at 3:1 on every surface", () => {
    // The accent fill, a button's color, is 2.46:1 on a light panel. The accent is a mark's color: 3:1 or more.
    const held = contrastChecks.filter((check) => check.ink === "accent" && check.on === null && check.min >= 3);
    assert.deepEqual(held.flatMap((check) => check.surfaces).toSorted(), [...surfaceRoles].toSorted());
    assert.doesNotMatch(ruleOf(`${CHOSEN_TAB}::after`), /accent-fill/);
  });
  test("a disabled tab is at half strength, and takes no color under the pointer", () => {
    const disabled = ruleOf('.tab:is(:disabled, [aria-disabled="true"])');
    assert.ok(disabled.includes("opacity: 0.5;") && disabled.includes("cursor: not-allowed;"));
    assert.ok(insideQuery("hover: hover", '.tab:hover:not(:disabled, [aria-disabled="true"])'), "a tab's hover is not kept to a pointer that hovers");
  });
  test("a tab's focus ring sits inside it, where the list's own scrolling can't cut it", () => {
    assert.ok(ruleOf(".tab:focus-visible").includes("outline-offset: -2px;"));
  });
  test("under a finger a tab is a row 44px tall", () => {
    assert.ok(coarseRule(".tab,\n    .disclosure > summary").includes("min-height: 2.75rem;"));
  });
  test("in forced colors the mark is the system's highlight, and a disabled tab is grayed at full strength", () => {
    const rules = rulesIn(forced);
    assert.ok(rules.some((rule) => rule.selectors.includes(`${CHOSEN_TAB}::after`) && rule.body.includes("border-bottom-color: Highlight;")), "the chosen tab's mark keeps a role's color");
    assert.ok(rules.some((rule) => rule.selectors.includes('.tab:is(:disabled, [aria-disabled="true"])') && rule.body.includes("color: GrayText;") && rule.body.includes("opacity: 1;")));
  });
});

describe("a breadcrumb", () => {
  test("draws the theme's own caret between its items, so none is written or read out", () => {
    const caret = ruleOf(".breadcrumb > li + li::before");
    for (const line of ["@apply icon-caret-right;", 'content: "";', "color: var(--role-text-tertiary);"]) assert.ok(caret.includes(line), line);
    // The icon's own drawing, not a mask variable of the prototype's.
    assert.doesNotMatch(components, /--bruhs-mask-/);
  });
  test("is the small body type in the secondary color, and wraps", () => {
    const list = ruleOf(".breadcrumb");
    for (const line of ["display: flex;", "flex-wrap: wrap;", "color: var(--role-text-secondary);", "font-family: var(--font-neon), var(--font-fallback);", "font-size: 0.875rem;"]) assert.ok(list.includes(line), line);
  });
  test("cuts a long name at 15rem", () => {
    const item = ruleOf(".breadcrumb :is(a, button),\n  .breadcrumb [aria-current]");
    for (const line of ["max-width: 15rem;", "overflow: hidden;", "text-overflow: ellipsis;", "white-space: nowrap;", "color: inherit;", "text-decoration: none;"]) assert.ok(item.includes(line), line);
  });
  test("the current place takes the text color at medium weight, and a link takes the plain fill under the pointer", () => {
    const current = ruleOf('.breadcrumb [aria-current]:not([aria-current="false"])');
    assert.ok(current.includes("color: var(--role-text);") && current.includes("font-weight: 500;"));
    assert.ok(insideQuery("hover: hover", ".breadcrumb :is(a, button):hover"));
  });
  test("under a finger a link is 44px tall, by room above and below its words, so a long name still ends in an ellipsis", () => {
    // A flex box draws no ellipsis: the room is padding, as a choice's is.
    const link = coarseRule(".breadcrumb :is(a, button)");
    assert.ok(link.includes("padding-block: calc((2.75rem - 1lh) / 2);"), link);
    assert.doesNotMatch(link, /display:/);
    // The rule that pads a link at rest must not outweigh this one: an attribute inside its :is() would.
    assert.doesNotMatch(components, /\.breadcrumb :is\([^)]*\[aria-current\][^)]*\) \{/);
  });
});

describe("a disclosure", () => {
  test("draws the theme's own caret before its words, in place of the browser's marker", () => {
    const summary = ruleOf(".disclosure > summary");
    for (const line of ["display: flex;", "align-items: center;", "list-style: none;", "cursor: pointer;", "color: var(--role-text);", "font-family: var(--font-argon), var(--font-fallback);", "font-weight: 500;"]) assert.ok(summary.includes(line), line);
    assert.ok(ruleOf(".disclosure > summary::-webkit-details-marker").includes("display: none;"));
    const caret = ruleOf(".disclosure > summary::before");
    for (const line of ["@apply icon-caret-right;", 'content: "";', "color: var(--role-text-secondary);"]) assert.ok(caret.includes(line), line);
  });
  test("turns the caret a quarter when it opens, and eases the turn only for someone who has not asked for less motion", () => {
    assert.ok(ruleOf(".disclosure[open] > summary::before").includes("rotate: 90deg;"));
    assert.doesNotMatch(ruleOf(".disclosure > summary::before"), /transition/);
    assert.ok(insideQuery("prefers-reduced-motion: no-preference", ".disclosure > summary::before"), "the caret's turn is eased for everyone");
  });
  test("sets what it holds under the words, in the secondary color", () => {
    // Inside `:where()`, so it weighs nothing: a button or a badge set straight inside keeps its own padding and color.
    assert.doesNotMatch(components, /\n  \.disclosure > :not\(summary\) \{/);
    const held = ruleOf(":where(.disclosure > :not(summary))");
    for (const line of ["padding: 0 0 --spacing(4) --spacing(6);", "color: var(--role-text-secondary);", "font-family: var(--font-neon), var(--font-fallback);"]) assert.ok(held.includes(line), line);
  });
  test("several in a group sit on hairlines", () => {
    assert.ok(ruleOf(".disclosure-group > .disclosure + .disclosure").includes("border-top: 1px solid var(--role-hairline);"));
  });
});

describe("the compiled bundle", () => {
  test("holds each named leaving in the form a script sets it off by", () => {
    // A page on the compiled stylesheet has no Tailwind to write `data-leaving:animate-rise-out` when it is named.
    assert.match(read("bundle.css"), /@source inline\("data-leaving:animate-\{fade,rise,drop,pop\}-out"\);/);
  });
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

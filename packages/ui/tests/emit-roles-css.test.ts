import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { emitRolesCss } from "../scripts/lib/emit-roles-css.ts";
import { cssValue, kebab, valueOf } from "../scripts/lib/roles.ts";
import { type Appearance, type Role, ringStrengths, semanticColors } from "../src/lib/semantic.ts";
import { computedAt, describeTree, type Element, parseRules, type Setting, type Tree } from "./cascade.ts";

const css = emitRolesCss();
const at = (needle: string) => { const i = css.indexOf(needle); assert.ok(i >= 0, `missing: ${needle}`); return i; };

const SETTINGS: readonly Setting[] = [false, true].flatMap((print) =>
  (["dark", "light"] as const).flatMap((scheme) => [false, true].map((contrast) => ({ scheme, contrast, print }))),
);
const CONTRASTS = [undefined, "more", "standard"] as const;
const THEMED: readonly Element[] = (["dark", "light", "system"] as const).flatMap((theme) => CONTRASTS.map((contrast) => ({ theme, contrast })));
const ROOTS: readonly Element[] = [...CONTRASTS.map((contrast) => ({ contrast })), ...THEMED];
const ISLANDS: readonly (Element | null)[] = [null, ...THEMED];

/** Every line of descent up to two islands deep, in a document and in a shadow root that loads only the theme. */
function trees(): Tree[] {
  const out: Tree[] = [];
  for (const outer of ISLANDS) for (const inner of ISLANDS) {
    const islands = [outer, inner].filter((island) => island !== null);
    for (const root of ROOTS) out.push({ kind: "document", chain: [root, ...islands, {}] });
    out.push({ kind: "shadow", chain: [{}, ...islands, {}] });
  }
  return out;
}

/**
 * What the innermost element should compute. The nearest data-theme decides light or dark, and with none it is dark.
 * An element that follows the system is light on paper. Contrast follows the first of these that says: data-contrast
 * on the element that set the theme, data-contrast on the root, the system.
 */
function wanted(table: Record<string, Role>, setting: Setting, tree: Tree): Map<string, string> {
  const nearest = tree.chain.findLastIndex((element, index) => element.theme !== undefined && !(tree.kind === "shadow" && index === 0));
  const theme = nearest < 0 ? "dark" : tree.chain[nearest].theme!;
  const scheme = theme === "system" ? (setting.print ? "light" : setting.scheme) : theme;
  const asked = (nearest >= 0 ? tree.chain[nearest].contrast : undefined) ?? (tree.kind === "document" ? tree.chain[0].contrast : undefined);
  const more = asked ? asked === "more" : setting.contrast;
  const appearance: Appearance = more ? `${scheme}HighContrast` : scheme;
  const out = new Map<string, string>([["color-scheme", theme === "system" ? (setting.print ? "light" : "light dark") : theme]]);
  for (const percent of ringStrengths.percents) out.set(`--ring-${percent}`, `${Number((percent * (more ? ringStrengths.highContrast : 1)).toFixed(4))}%`);
  for (const [name, spec] of Object.entries(table)) out.set(`--role-${kebab(name)}`, cssValue(valueOf(spec, appearance)));
  return out;
}

/** One line per tree and system setting where the stylesheet computes something other than what is wanted. */
function wrongStates(sheet: string, table: Record<string, Role>): string[] {
  const rules = parseRules(sheet);
  const wrong: string[] = [];
  for (const setting of SETTINGS) for (const tree of trees()) {
    const got = computedAt(rules, setting, tree);
    for (const [name, value] of wanted(table, setting, tree)) {
      if (got.get(name) === value) continue;
      wrong.push(`${setting.scheme} system${setting.contrast ? " with increased contrast" : ""}${setting.print ? ", on paper" : ""}, ${describeTree(tree)}: ${name} is ${got.get(name)}, not ${value}`);
      break;
    }
  }
  return wrong;
}

const none = (wrong: readonly string[]) => assert.equal(wrong.length, 0, `${wrong.length} states are wrong, starting with:\n${wrong.slice(0, 6).join("\n")}`);

describe("emitRolesCss", () => {
  test("declares dark on the root, with the ring strengths", () => {
    at("color-scheme: dark;");
    at("--ring-5: 5%;");
    at("--ring-20: 20%;");
    at("--role-canvas: var(--color-longan-950);");
    at("--role-surface-floating: color-mix(in oklab, var(--color-longan-800) 90%, var(--color-longan-700));");
    at("--role-hairline: color-mix(in oklab, var(--color-rambutan-100) 10%, transparent);");
  });
  test("declares light, follow-the-system and increased contrast", () => {
    at("--role-canvas: var(--color-longan-50);");
    at('[data-theme="system"] { color-scheme: light dark; }');
    at("@media (prefers-color-scheme: light), print {");
    at("@media (prefers-contrast: more) {");
    at("--ring-10: 25%;");
    at("--role-text-secondary: var(--color-rambutan-300);");
    at("--role-fill-hover: color-mix(in oklab, var(--color-rambutan-100) 20%, transparent);");
  });
  test("gives every element the appearance its nearest data-theme and the contrast settings ask for", () => {
    // 10,400 states: four system settings on screen and on paper, every root, up to two nested islands, in a document
    // and in a shadow root.
    none(wrongStates(css, semanticColors));
  });
  test("lets data-contrast turn increased contrast off as well as on", () => {
    at('[data-contrast="standard"]');
    const rules = parseRules(css);
    const asks = { scheme: "dark", contrast: true, print: false } as const;
    const ring = (tree: Tree) => computedAt(rules, asks, tree).get("--ring-10");
    assert.equal(ring({ kind: "document", chain: [{}] }), "25%");
    assert.equal(ring({ kind: "document", chain: [{ contrast: "standard" }] }), "10%");
    // The attribute beside data-theme is nearer than the one on the root.
    assert.equal(ring({ kind: "document", chain: [{ contrast: "standard" }, { theme: "light", contrast: "more" }] }), "25%");
    assert.equal(ring({ kind: "document", chain: [{ contrast: "more" }, { theme: "light", contrast: "standard" }] }), "10%");
  });
  test("makes an element that follows the system light on paper, whatever scheme the browser reports there", () => {
    const rules = parseRules(css);
    const canvas = (setting: Setting, element: Element) => computedAt(rules, setting, { kind: "document", chain: [element] }).get("--role-canvas");
    const paper = { scheme: "dark", contrast: false, print: true } as const;
    assert.equal(canvas(paper, { theme: "system" }), "var(--color-longan-50)");
    // A page that is dark by choice or by default stays as it is: its own dark utilities would not follow.
    assert.equal(canvas(paper, { theme: "dark" }), "var(--color-longan-950)");
    assert.equal(canvas(paper, {}), "var(--color-longan-950)");
  });
  test("keeps a variant only one side has from leaking into the other", () => {
    // Under the system setting the root's dark block also matches a light root, so each side must restate the role.
    const table: Record<string, Role> = {
      canvas: { dark: "longan-950", light: "longan-50" },
      darkOnly: { dark: "longan-600", light: "longan-700", darkHighContrast: "longan-500" },
      lightOnly: { dark: "longan-600", light: "longan-700", lightHighContrast: "longan-800" },
    };
    none(wrongStates(emitRolesCss(table), table));
  });
  test("restates in increased contrast only the roles a variant touches", () => {
    const out = emitRolesCss({ canvas: { dark: "longan-950", light: "longan-50" }, mark: { dark: "longan-600", light: "longan-700", darkHighContrast: "longan-500" } });
    const contrast = out.slice(out.indexOf("@media (prefers-contrast: more) {"), out.indexOf("@theme inline {"));
    assert.ok(contrast.includes("--role-mark: var(--color-longan-500);"));
    assert.ok(contrast.includes("--role-mark: var(--color-longan-700);"));
    assert.equal(contrast.includes("--role-canvas"), false);
  });
  test("maps utilities to role variables, public roles only", () => {
    at("@theme inline {");
    at("--color-fg-secondary: var(--role-text-secondary);");
    at("--color-surface-card: var(--role-surface-card);");
    assert.equal(css.includes("--color-ring:"), false);
    assert.equal(css.includes("--color-control-raised:"), false);
    assert.equal(css.match(/--color-[\w-]+: var\(--role-/g)?.length, 29);
  });
  test("uses no light-dark() and no calc()", () => {
    assert.equal(/light-dark\(|calc\(/.test(css), false);
  });
});

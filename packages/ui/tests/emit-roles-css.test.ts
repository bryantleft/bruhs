import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { emitRolesCss } from "../scripts/lib/emit-roles-css.ts";
import { cssValue, kebab, valueOf } from "../scripts/lib/roles.ts";
import { type Appearance, type Role, ringStrengths, semanticColors } from "../src/lib/semantic.ts";
import { computedAt, describeTree, type Element, parseRules, type Setting, type Tree } from "./cascade.ts";

const css = emitRolesCss();
const at = (needle: string) => { const i = css.indexOf(needle); assert.ok(i >= 0, `missing: ${needle}`); return i; };

const SETTINGS: readonly Setting[] = [
  { scheme: "dark", contrast: false },
  { scheme: "light", contrast: false },
  { scheme: "dark", contrast: true },
  { scheme: "light", contrast: true },
];
const THEMED: readonly Element[] = (["dark", "light", "system"] as const).flatMap((theme) => [{ theme }, { theme, contrast: true }]);
const ROOTS: readonly Element[] = [{}, { contrast: true }, ...THEMED];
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
 * Contrast is increased when the system asks, when the root has data-contrast, or when the element that set the theme
 * has it.
 */
function wanted(table: Record<string, Role>, setting: Setting, tree: Tree): Map<string, string> {
  const nearest = tree.chain.findLastIndex((element, index) => element.theme !== undefined && !(tree.kind === "shadow" && index === 0));
  const theme = nearest < 0 ? "dark" : tree.chain[nearest].theme!;
  const scheme = theme === "system" ? setting.scheme : theme;
  const more = setting.contrast || (tree.kind === "document" && tree.chain[0].contrast === true) || (nearest >= 0 && tree.chain[nearest].contrast === true);
  const appearance: Appearance = more ? `${scheme}HighContrast` : scheme;
  const out = new Map<string, string>([["color-scheme", theme === "system" ? "light dark" : theme]]);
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
      wrong.push(`${setting.scheme} system${setting.contrast ? " with increased contrast" : ""}, ${describeTree(tree)}: ${name} is ${got.get(name)}, not ${value}`);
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
    at("@media (prefers-color-scheme: light) {");
    at("@media (prefers-contrast: more) {");
    at("--ring-10: 25%;");
    at("--role-text-secondary: var(--color-rambutan-300);");
    at("--role-fill-hover: color-mix(in oklab, var(--color-rambutan-100) 20%, transparent);");
  });
  test("gives every element the appearance its nearest data-theme and the contrast settings ask for", () => {
    // 1,764 states: four system settings, every root, up to two nested islands, in a document and in a shadow root.
    none(wrongStates(css, semanticColors));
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

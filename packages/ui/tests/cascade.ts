/**
 * A model of the CSS cascade, just enough for the role stylesheet: rules in one layer, media conditions on print and
 * on the system's colour scheme and contrast, and selectors built from `:root`, `:host`, `[data-theme]`,
 * `[data-contrast]` and `:where()`. Every property it handles inherits. It throws on anything else, so a test fails
 * loudly if the generator starts writing something the model can't read.
 */
export interface Setting {
  readonly scheme: "dark" | "light";
  readonly contrast: boolean;
  /** True on paper. Browsers disagree on the colour scheme they report there, so the model keeps the system's. */
  readonly print: boolean;
}

export interface Element {
  readonly theme?: "dark" | "light" | "system";
  readonly contrast?: "more" | "standard";
}

/** One line of descent, outermost first: the root of a document, or the host of a shadow root that loads the sheet. */
export interface Tree {
  readonly kind: "document" | "shadow";
  readonly chain: readonly Element[];
}

export interface Rule {
  readonly selectors: readonly string[];
  /** One entry per enclosing `@media`: its comma-separated queries, each a list of conditions that must all hold. */
  readonly media: readonly (readonly (readonly string[])[])[];
  readonly declarations: ReadonlyMap<string, string>;
  readonly order: number;
}

export function parseRules(css: string): Rule[] {
  const text = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const rules: Rule[] = [];
  const closeOf = (open: number): number => {
    for (let depth = 0, i = open; i < text.length; i++) {
      if (text[i] === "{") depth += 1;
      if (text[i] === "}" && --depth === 0) return i;
    }
    throw new Error("The stylesheet has an unclosed block.");
  };
  const walk = (from: number, to: number, media: Rule["media"]): void => {
    for (let at = from; at < to; ) {
      const open = text.indexOf("{", at);
      if (open < 0 || open >= to) return;
      const prelude = text.slice(at, open).trim();
      const close = closeOf(open);
      if (prelude.startsWith("@layer")) walk(open + 1, close, media);
      else if (prelude.startsWith("@media")) {
        const queries = prelude.slice("@media".length).split(",").map((query) => query.split(" and ").map((part) => part.trim()));
        walk(open + 1, close, [...media, queries]);
      } else if (prelude.startsWith("@theme") || prelude.startsWith("@utility")) {
        // Utility names, and the tones' utilities: neither takes part in the cascade of the roles.
      } else if (prelude.startsWith("@")) throw new Error(`The cascade model can't read ${prelude}.`);
      else {
        const declarations = new Map<string, string>();
        for (const line of text.slice(open + 1, close).split(";")) {
          const colon = line.indexOf(":");
          if (colon > 0) declarations.set(line.slice(0, colon).trim(), line.slice(colon + 1).trim());
        }
        rules.push({ selectors: prelude.split(",").map((selector) => selector.trim()), media, declarations, order: rules.length });
      }
      at = close + 1;
    }
  };
  walk(0, text.length, []);
  return rules;
}

function holds(condition: string, setting: Setting): boolean {
  switch (condition) {
    case "print":
      return setting.print;
    case "(prefers-color-scheme: light)":
      return setting.scheme === "light";
    case "(prefers-color-scheme: dark)":
      return setting.scheme === "dark";
    case "(prefers-contrast: more)":
      return setting.contrast;
    default:
      throw new Error(`The cascade model can't read the media condition ${condition}.`);
  }
}

const SIMPLE = /:root|:host|\[data-theme="(?:dark|light|system)"\]|\[data-contrast="(?:more|standard)"\]/g;

function fits(simple: string, tree: Tree, index: number): boolean {
  if (simple === ":root") return tree.kind === "document" && index === 0;
  if (simple === ":host") return tree.kind === "shadow" && index === 0;
  // From inside a shadow root, only :host reaches the host.
  if (tree.kind === "shadow" && index === 0) return false;
  const element = tree.chain[index];
  const contrast = simple.match(/^\[data-contrast="(more|standard)"\]$/);
  if (contrast) return element.contrast === contrast[1];
  return simple === `[data-theme="${element.theme}"]`;
}

/** One compound selector's simple selectors, and whether it sits in `:where()` and so counts for nothing. */
function compoundOf(text: string, selector: string): { simples: readonly string[]; counts: boolean } {
  const inside = text.match(/^:where\((.+)\)$/);
  const compound = inside ? inside[1] : text;
  const simples = compound.match(SIMPLE) ?? [];
  if (simples.join("") !== compound) throw new Error(`The cascade model can't read the selector ${selector}.`);
  return { simples, counts: !inside };
}

/** The selector's specificity where it matches the element, or -1. Every simple selector here is class-level. */
function specificityAt(selector: string, tree: Tree, index: number): number {
  const compounds = selector.split(/\s+/);
  if (compounds.length > 2) throw new Error(`The cascade model can't read the selector ${selector}.`);
  const parts = compounds.map((compound) => compoundOf(compound, selector));
  const subject = parts[parts.length - 1];
  if (!subject.simples.every((simple) => fits(simple, tree, index))) return -1;
  if (parts.length === 2) {
    const ancestor = parts[0];
    let found = false;
    for (let above = index - 1; above >= 0 && !found; above--) found = ancestor.simples.every((simple) => fits(simple, tree, above));
    if (!found) return -1;
  }
  return parts.reduce((sum, part) => sum + (part.counts ? part.simples.length : 0), 0);
}

/** What the innermost element of the tree computes for every property the rules declare. */
export function computedAt(rules: readonly Rule[], setting: Setting, tree: Tree): Map<string, string> {
  const live = rules.filter((rule) => rule.media.every((queries) => queries.some((query) => query.every((condition) => holds(condition, setting)))));
  const computed = new Map<string, string>();
  for (let index = 0; index < tree.chain.length; index++) {
    const won = new Map<string, { value: string; specificity: number; order: number }>();
    for (const rule of live) {
      const specificity = Math.max(...rule.selectors.map((selector) => specificityAt(selector, tree, index)));
      if (specificity < 0) continue;
      for (const [name, value] of rule.declarations) {
        const held = won.get(name);
        if (!held || specificity > held.specificity || (specificity === held.specificity && rule.order > held.order)) {
          won.set(name, { value, specificity, order: rule.order });
        }
      }
    }
    for (const [name, { value }] of won) computed.set(name, value);
  }
  return computed;
}

const attributes = (element: Element): string => `${element.theme ? ` data-theme="${element.theme}"` : ""}${element.contrast ? ` data-contrast="${element.contrast}"` : ""}`;

/** The tree as markup, for a failure message. */
export function describeTree(tree: Tree): string {
  return tree.chain.map((element, index) => `<${index === 0 ? (tree.kind === "document" ? "html" : "host") : "div"}${attributes(element)}>`).join(" ");
}

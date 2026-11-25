/**
 * A model of the CSS cascade, just enough for the role stylesheet: rules in one layer, media conditions on the system's
 * colour scheme and contrast, and selectors built from `:root`, `:host`, `[data-theme]` and `[data-contrast]`. Every
 * property it handles inherits. It throws on anything else, so a test fails loudly if the generator starts writing
 * something the model can't read.
 */
export interface Setting {
  readonly scheme: "dark" | "light";
  readonly contrast: boolean;
}

export interface Element {
  readonly theme?: "dark" | "light" | "system";
  readonly contrast?: boolean;
}

/** One line of descent, outermost first: the root of a document, or the host of a shadow root that loads the sheet. */
export interface Tree {
  readonly kind: "document" | "shadow";
  readonly chain: readonly Element[];
}

export interface Rule {
  readonly selectors: readonly string[];
  readonly media: readonly string[];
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
  const walk = (from: number, to: number, media: readonly string[]): void => {
    for (let at = from; at < to; ) {
      const open = text.indexOf("{", at);
      if (open < 0 || open >= to) return;
      const prelude = text.slice(at, open).trim();
      const close = closeOf(open);
      if (prelude.startsWith("@layer")) walk(open + 1, close, media);
      else if (prelude.startsWith("@media")) walk(open + 1, close, [...media, ...prelude.slice("@media".length).split(" and ").map((part) => part.trim())]);
      else if (prelude.startsWith("@theme")) {
        // Utility names, which take no part in the cascade.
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

function applies(feature: string, setting: Setting): boolean {
  switch (feature) {
    case "(prefers-color-scheme: light)":
      return setting.scheme === "light";
    case "(prefers-color-scheme: dark)":
      return setting.scheme === "dark";
    case "(prefers-contrast: more)":
      return setting.contrast;
    default:
      throw new Error(`The cascade model can't read the media feature ${feature}.`);
  }
}

function fits(simple: string, tree: Tree, index: number): boolean {
  if (simple === ":root") return tree.kind === "document" && index === 0;
  if (simple === ":host") return tree.kind === "shadow" && index === 0;
  // From inside a shadow root, only :host reaches the host.
  if (tree.kind === "shadow" && index === 0) return false;
  const element = tree.chain[index];
  if (simple === '[data-contrast="more"]') return element.contrast === true;
  return simple === `[data-theme="${element.theme}"]`;
}

/** The selector's specificity where it matches the element, or -1. Every simple selector here is class-level. */
function specificityAt(selector: string, tree: Tree, index: number): number {
  const compounds = selector.split(/\s+/);
  if (compounds.length > 2) throw new Error(`The cascade model can't read the selector ${selector}.`);
  const parts = compounds.map((compound) => {
    const simples = compound.match(/:root|:host|\[data-theme="(?:dark|light|system)"\]|\[data-contrast="more"\]/g) ?? [];
    if (simples.join("") !== compound) throw new Error(`The cascade model can't read the selector ${selector}.`);
    return simples;
  });
  const subject = parts[parts.length - 1];
  if (!subject.every((simple) => fits(simple, tree, index))) return -1;
  if (parts.length === 2) {
    const ancestor = parts[0];
    let found = false;
    for (let above = index - 1; above >= 0 && !found; above--) found = ancestor.every((simple) => fits(simple, tree, above));
    if (!found) return -1;
  }
  return parts.reduce((sum, simples) => sum + simples.length, 0);
}

/** What the innermost element of the tree computes for every property the rules declare. */
export function computedAt(rules: readonly Rule[], setting: Setting, tree: Tree): Map<string, string> {
  const live = rules.filter((rule) => rule.media.every((feature) => applies(feature, setting)));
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

const attributes = (element: Element): string => `${element.theme ? ` data-theme="${element.theme}"` : ""}${element.contrast ? ' data-contrast="more"' : ""}`;

/** The tree as markup, for a failure message. */
export function describeTree(tree: Tree): string {
  return tree.chain.map((element, index) => `<${index === 0 ? (tree.kind === "document" ? "html" : "host") : "div"}${attributes(element)}>`).join(" ");
}

import tokens from "@bruhs/theme/tokens.json";

/**
 * Literal values of the theme's colour tokens, from the token file @bruhs/theme generates.
 * Used where a CSS variable can't be: copy-paste code samples that must work without the
 * theme. Import only from `.astro` frontmatter (server side).
 */
const COLORS: Readonly<Record<string, { readonly value: string } | undefined>> = tokens.colors;

/** The literal value of a colour token such as `"lychee-500"` or `"bruh-base"`. */
export function colorToken(name: string): string {
  const value = COLORS[name]?.value;
  if (!value) {
    throw new Error(`@bruhs/theme has no literal colour token --color-${name}`);
  }
  return value;
}

/**
 * The page a mistyped address most likely meant, for the page a missing address lands on. Pure, so it is tested
 * without a browser.
 */

export interface Meant {
  readonly path: string;
  readonly name: string;
}

const words = (text: string): string =>
  text
    .toLowerCase()
    .replace(/\.html?$/, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/** How many letters must change to turn one word into the other. */
function distance(a: string, b: string): number {
  // Two rows back as well as one: a swap is read from the row before the last.
  let before: number[] = [];
  let row = Array.from({ length: b.length + 1 }, (_, at) => at);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      // A swap of two letters side by side counts as one change, as it is one slip of the fingers.
      const swapped = i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1];
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1), swapped ? before[j - 2] + 1 : Infinity);
    }
    before = row;
    row = next;
  }
  return row[b.length];
}

/**
 * The page whose address or name is nearest to the last part of an address, or null when none is near enough: a third
 * of the longer word's letters may change, and at least one. A word of one letter, the root and `/404` find nothing.
 */
export function nearestPage(address: string, pages: readonly { readonly path: string; readonly name: string }[]): Meant | null {
  const parts = address.split("/").map(words).filter(Boolean);
  const word = parts.at(-1);
  if (!word || word.length < 2 || word === "404") return null;
  let best: { page: Meant; score: number } | null = null;
  for (const page of pages) {
    if (page.path === "/") continue;
    for (const name of [words(page.path), words(page.name)]) {
      const score = distance(word, name);
      if (score <= Math.max(1, Math.floor(Math.max(word.length, name.length) / 3)) && (!best || score < best.score)) best = { page: { path: page.path, name: page.name }, score };
    }
  }
  return best?.page ?? null;
}

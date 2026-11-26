/**
 * The icon drawings and how to read them: Phosphor's table, Bruhs' own drawings, and the core list.
 *
 * Plain JavaScript, so Tailwind's plugin loader, the linter, a site's build and a page all take it as it is. Everything
 * here but `loadTables` is pure and runs anywhere, a browser included.
 */

/** @typedef {{ box: number, paths: string[] }} Drawing A drawing on a square grid `box` units wide. */
/**
 * @typedef {object} Tables
 * @property {Record<string, [string[], string[], string[]]>} phosphor Each Phosphor icon's bold, regular and fill cuts, on a 256 grid.
 * @property {Record<string, Record<string, string[]>>} bruhs Bruhs' own drawings: for each name, the sizes it was drawn at ("16", "20", "24", and "fill-16" and so on), each on a grid of its own size.
 * @property {Record<string, string>} core The core list: each icon an app uses, with its SF Symbol.
 */

/**
 * The three tables, read from beside this file. Node only: a page fetches what it needs instead.
 * @returns {Tables}
 */
export function loadTables() {
  // Asked for here, not imported at the top, so a page that imports the functions below never meets node:fs.
  const { readFileSync } = process.getBuiltinModule("node:fs");
  const read = (name) => JSON.parse(readFileSync(new URL(`./${name}`, import.meta.url), "utf8"));
  return { phosphor: read("phosphor.json"), bruhs: read("bruhs.json"), core: read("core.json") };
}

/**
 * Every icon's name, from either table, sorted.
 * @param {Pick<Tables, "phosphor" | "bruhs">} tables
 * @returns {string[]}
 */
export function namesOf(tables) {
  return [...new Set([...Object.keys(tables.phosphor), ...Object.keys(tables.bruhs)])].sort();
}

/**
 * An icon's drawing at a size. A Bruhs drawing for that size and cut wins. Otherwise it is Phosphor's: bold at 16,
 * regular at 20 and 24, and fill when asked. Undefined when no table has it at that size.
 * @param {Pick<Tables, "phosphor" | "bruhs">} tables
 * @param {string} name
 * @param {16 | 20 | 24} [size]
 * @param {boolean} [fill]
 * @returns {Drawing | undefined}
 */
export function drawingOf(tables, name, size = 16, fill = false) {
  const own = tables.bruhs[name]?.[`${fill ? "fill-" : ""}${size}`];
  if (own) return { box: size, paths: own };
  const cuts = tables.phosphor[name];
  if (!cuts) return undefined;
  return { box: 256, paths: cuts[fill ? 2 : size === 16 ? 0 : 1] };
}

/**
 * A drawing as an SVG document. It names no fill: a mask needs none, and a caller that shows it adds its own.
 * @param {Drawing} drawing
 * @returns {string}
 */
export function svgOf(drawing) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${drawing.box} ${drawing.box}">${drawing.paths.map((d) => `<path d="${d}"/>`).join("")}</svg>`;
}

/**
 * An SVG document as a CSS url() of a data URL, for a mask. Only what a URL in a stylesheet can't hold as it is gets
 * encoded, which keeps a drawing near the size of its path data.
 * @param {string} svg
 * @returns {string}
 */
export function dataUrl(svg) {
  return `url("data:image/svg+xml,${svg.replace(/%/g, "%25").replace(/#/g, "%23").replace(/</g, "%3C").replace(/>/g, "%3E").replace(/"/g, "'")}")`;
}

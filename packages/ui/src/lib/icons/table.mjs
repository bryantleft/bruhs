/**
 * The icon drawings and how to read them: Phosphor's table, Bruhs' own drawings, and the core list.
 *
 * Plain JavaScript, so Tailwind's plugin loader, the linter, a site's build and a page all take it as it is. Everything
 * here is pure and runs anywhere, a browser included. Reading the tables from disk is load.mjs's, which is Node's alone:
 * kept here, a page's bundler followed it and shipped every file beside this one.
 */

/** @typedef {{ box: number, paths: string[] }} Drawing A drawing on a square grid `box` units wide. */
/**
 * @typedef {object} Tables
 * @property {Record<string, [string[], string[], string[]]>} phosphor Each Phosphor icon's bold, regular and fill cuts, on a 256 grid.
 * @property {Record<string, Record<string, string[]>>} bruhs Bruhs' own drawings: for each name, the sizes it was drawn at ("16", "20", "24", and "fill-16" and so on), each on a grid of its own size.
 * @property {Record<string, string>} core The core list: each icon an app uses, with its SF Symbol.
 */

/**
 * Every icon's name, from either table, sorted.
 * @param {Pick<Tables, "phosphor" | "bruhs">} tables
 * @returns {string[]}
 */
export function namesOf(tables) {
  return [...new Set([...Object.keys(tables.phosphor), ...Object.keys(tables.bruhs)])].sort();
}

/**
 * Every icon that has a fill cut: each of Phosphor's, and any of Bruhs' own that was drawn one. A name that is Bruhs'
 * alone has none unless one was drawn for it: a face is a solid already, and a fruit is an outline.
 * @param {Pick<Tables, "phosphor" | "bruhs">} tables
 * @returns {string[]}
 */
export function fillNamesOf(tables) {
  return namesOf(tables).filter((name) => Object.hasOwn(tables.phosphor, name) || Object.keys(tables.bruhs[name]).some((cut) => cut.startsWith("fill-")));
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
  // A table is an object, and every object answers to "constructor" and "toString". Only a name of its own is an icon.
  const own = Object.hasOwn(tables.bruhs, name) ? tables.bruhs[name][`${fill ? "fill-" : ""}${size}`] : undefined;
  if (own) return { box: size, paths: own };
  const cuts = Object.hasOwn(tables.phosphor, name) ? tables.phosphor[name] : undefined;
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

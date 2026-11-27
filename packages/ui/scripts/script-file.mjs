/**
 * What dist/bruhs.js holds: the optional script without its comments. A third of the source is words for whoever
 * changes it, which a page has no use for, and no minifier is run: the file reads as the source does.
 *
 * Only whole lines of comment are left out. It throws at anything it cannot be sure of, rather than guess.
 */

const FIRST = "// The optional script of @bruhs/theme. Its source, with a word on what each part is for, is src/script/index.mjs.";

/** @param {string} source */
export function shipped(source) {
  const kept = [];
  let inside = false;
  for (const [index, line] of source.split("\n").entries()) {
    const at = `line ${index + 1}`;
    const text = line.trim();
    if (inside || text.startsWith("/*")) {
      const end = text.indexOf("*/", inside ? 0 : 2);
      inside = end < 0;
      if (!inside && end + 2 < text.length) throw new Error(`${at}: code follows the end of a comment, and would be left out with it`);
      continue;
    }
    if (text.startsWith("//")) continue;
    // A line of a template that starts like a comment is not one, and nothing here reads templates.
    if ((line.match(/`/g) ?? []).length % 2) throw new Error(`${at}: a template runs over lines, so a line of it could pass for a comment`);
    // One empty line between parts is kept, and none at the top.
    if (text || kept.at(-1)) kept.push(line);
  }
  if (inside) throw new Error("a comment never ends, and would take the rest of the file with it");
  while (kept.at(-1) === "") kept.pop();
  return `${[FIRST, ...kept].join("\n")}\n`;
}

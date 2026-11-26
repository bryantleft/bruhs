#!/usr/bin/env node
/**
 * Finishes dist/bruhs.css after Tailwind has written it, by taking the theme's own font rules out.
 *
 * The bundle is built from the theme's stylesheet, so it gets the theme's font rules, which load from /fonts/: the root
 * of whatever site serves the page. The bundle has rules of its own, which load from beside it, and those are the ones
 * a page uses. But for a character no Monaspace file has, an emoji or a Chinese character, a browser goes back through
 * every rule of the family, and so it asked the site's root for two files that aren't there.
 *
 * The rules can't be left out at the source: they come in with the theme's stylesheet, which apps import whole.
 */
import { readFileSync, writeFileSync } from "node:fs";

const file = new URL("../dist/bruhs.css", import.meta.url);
const css = readFileSync(file, "utf8");
// A font rule holds no braces of its own, so it ends at the first one that closes.
const rule = /@font-face\s*\{[^}]*url\(\s*["']?\/fonts\/[^}]*\}\s*/g;
const found = css.match(rule)?.length ?? 0;
// Five families, each with its main file and its extended one. Any other count means the theme's rules changed shape,
// and this must be looked at again before a bundle goes out.
if (found !== 10) {
  console.error(`finish-bundle: dist/bruhs.css has ${found} font rules that load from /fonts/, where the theme has 10. Build it with Tailwind first, and check src/styles/fonts.css.`);
  process.exit(1);
}
writeFileSync(file, css.replace(rule, ""));
console.log(`finish-bundle: took the theme's ${found} root-path font rules out of dist/bruhs.css`);

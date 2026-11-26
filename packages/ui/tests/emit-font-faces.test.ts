import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { emitFontFaces, FAMILIES } from "../scripts/lib/emit-font-faces.ts";
import { codePoints } from "../scripts/lib/font-file.ts";
import { extendedRange } from "../scripts/lib/font-ranges.ts";

const font = (name: string) => fileURLToPath(new URL(`../fonts/${name}`, import.meta.url));
const style = (name: string) => fileURLToPath(new URL(`../src/styles/${name}`, import.meta.url));
const strip = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, "");

const neon = extendedRange(font("MonaspaceNeonVariable.woff2"), font("extended/MonaspaceNeonVariable.woff2"));
const bounds = (range: string) => {
  const [first, last = first] = range.slice(2).split("-").map((hex) => Number.parseInt(hex, 16));
  return [first, last] as const;
};
const covers = (ranges: readonly string[], codePoint: number) => ranges.some((range) => codePoint >= bounds(range)[0] && codePoint <= bounds(range)[1]);
/** The rules that load a font file, in order. The stand-in's rules name a local font and hold no url(. */
const fileFaces = (css: string) => [...css.matchAll(/@font-face \{([^}]*)\}/g)].map((match) => match[1]).filter((body) => body.includes("url("));

test("an extended range is exactly what the new file adds", () => {
  const old = new Set(codePoints(font("MonaspaceNeonVariable.woff2")));
  const added = codePoints(font("extended/MonaspaceNeonVariable.woff2")).filter((cp) => !old.has(cp) && !/\p{Emoji}/u.test(String.fromCodePoint(cp)));
  assert.equal(neon.length, 351);
  const within = neon.flatMap((range) => Array.from({ length: bounds(range)[1] - bounds(range)[0] + 1 }, (_, i) => bounds(range)[0] + i));
  assert.deepEqual(within, added);
  for (const range of neon) assert.match(range, /^U\+[0-9A-F]+(?:-[0-9A-F]+)?$/, `${range} is not written the way CSS takes it`);
});

test("a character neither release has is in no range", () => {
  // The Command key sign is in the site's header. A range that took it in would fetch the file on every page.
  for (const codePoint of [0x2318, 0x4e2d, 0x41]) assert.ok(!covers(neon, codePoint), `U+${codePoint.toString(16)} is covered`);
});

test("a character that can be an emoji is left to the system", () => {
  // An emoji by default: the file's one-color drawing would take the emoji's place.
  for (const codePoint of [0x2b50, 0x1f512, 0x26a1]) assert.ok(!covers(neon, codePoint), `U+${codePoint.toString(16)} is covered`);
  // Text by default, and an emoji when a selector follows it, as the warning sign usually is written. A browser fetches
  // the file for the character and then draws the system's emoji all the same: a file paid for and nothing shown from it.
  for (const codePoint of [0x26a0, 0x2139, 0x2714, 0x2611, 0x2b06]) assert.ok(!covers(neon, codePoint), `U+${codePoint.toString(16)} is covered`);
  assert.ok(covers(neon, 0x2713) && covers(neon, 0x2610) && covers(neon, 0x2715), "the check mark, the empty box and the cross are never emoji and stay");
  assert.ok(covers(neon, 0x3bb) && covers(neon, 0x416) && covers(neon, 0x2500), "Greek, Cyrillic and box lines are what the file is for");
});

test("each family has its own range", () => {
  const krypton = extendedRange(font("MonaspaceKryptonVariable.woff2"), font("extended/MonaspaceKryptonVariable.woff2"));
  assert.ok(covers(neon, 0x312) && !covers(krypton, 0x312));
});

test("the rules are today's five, then five for the extended files", () => {
  const faces = fileFaces(emitFontFaces("/fonts/"));
  assert.equal(faces.length, 10);
  for (const [i, family] of FAMILIES.entries()) {
    assert.match(
      faces[i],
      new RegExp(
        `font-family: "Monaspace${family}Variable";\\s+font-stretch: 100% 125%;\\s+font-style: normal;\\s+font-weight: 200 800;\\s+font-display: swap;\\s+src: url\\("/fonts/Monaspace${family}Variable\\.woff2"\\) format\\("woff2"\\),\\s+url\\("/fonts/Monaspace${family}Variable\\.woff"\\) format\\("woff"\\);`,
      ),
    );
    assert.ok(!faces[i].includes("unicode-range"), `${family}'s main rule has a range`);
    // After every main rule: for a character in its range, the last rule that covers it is the one a browser uses.
    assert.match(
      faces[i + 5],
      new RegExp(
        `font-family: "Monaspace${family}Variable";\\s+font-stretch: 100% 125%;\\s+font-style: normal;\\s+font-weight: 200 800;\\s+font-display: swap;\\s+src: url\\("/fonts/extended/Monaspace${family}Variable\\.woff2"\\) format\\("woff2"\\);\\s+unicode-range: U\\+129, `,
      ),
    );
  }
});

test("the bundle's rules point beside the bundle", () => {
  const css = emitFontFaces("./fonts/");
  assert.ok(css.includes('url("./fonts/MonaspaceNeonVariable.woff2")'));
  assert.ok(css.includes('url("./fonts/extended/MonaspaceNeonVariable.woff2")'));
  assert.ok(!css.includes('url("/fonts/'));
});

test("the stylesheets on disk are what the files give", () => {
  assert.equal(readFileSync(style("fonts.css"), "utf8"), emitFontFaces("/fonts/"));
  assert.equal(readFileSync(style("fonts-bundle.css"), "utf8"), emitFontFaces("./fonts/"));
});

test("the theme and the bundle load the rules and write none of their own", () => {
  // The theme's own rules are in base.css, which index.css starts from.
  const base = readFileSync(style("base.css"), "utf8");
  const bundle = readFileSync(style("bundle.css"), "utf8");
  assert.match(strip(base), /^\s*@import "\.\/roles\.css";\n@import "\.\/fonts\.css";\n/);
  assert.ok(!strip(base).includes("@font-face"));
  assert.ok(!strip(readFileSync(style("index.css"), "utf8")).includes("@font-face"));
  assert.ok(!strip(bundle).includes("@font-face"));
  // Straight after the theme, so the bundle's rules come later and win over the theme's.
  assert.match(strip(bundle), /@import "\.\/index\.css";\s+@import "\.\/fonts-bundle\.css";/);
});

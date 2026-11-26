import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { emitFontFaces } from "../scripts/lib/emit-font-faces.ts";
import { fitted, LOCAL_FONTS, MONASPACE } from "../scripts/lib/font-fallbacks.ts";
import { advanceOf, measurements } from "../scripts/lib/font-file.ts";
import { readTheme } from "../scripts/lib/theme.ts";

const font = (name: string) => fileURLToPath(new URL(`../fonts/${name}`, import.meta.url));
const style = (name: string) => readFileSync(new URL(`../src/styles/${name}`, import.meta.url), "utf8");
const strip = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, "");

describe("the stand-in font", () => {
  test("is fitted to measurements that are the font files' own", () => {
    for (const family of ["Argon", "Krypton", "Neon", "Radon", "Xenon"]) {
      const { unitsPerEm, ascent, descent, lineGap } = measurements(font(`Monaspace${family}Variable.woff2`));
      assert.deepEqual({ unitsPerEm, ascent, descent, lineGap, advance: advanceOf(font(`Monaspace${family}Variable.woff`), 0x30) }, MONASPACE, family);
    }
  });

  test("gives Menlo Monaspace's width and height", () => {
    const menlo = LOCAL_FONTS.find((local) => local.name === "Menlo");
    assert.ok(menlo);
    assert.deepEqual(fitted(menlo), { sizeAdjust: "102.98%", ascentOverride: "75.99%", descentOverride: "21.12%", lineGapOverride: "19.42%" });
  });

  test("sets every stand-in a character 0.62em wide and a line as tall as Monaspace's", () => {
    for (const local of LOCAL_FONTS) {
      const fit = fitted(local);
      const scale = Number.parseFloat(fit.sizeAdjust) / 100;
      assert.ok(Math.abs((local.advance / local.unitsPerEm) * scale - 0.62) < 0.0001, `${local.name} is not 0.62em wide`);
      // The browser multiplies each override by the size adjustment, so the product is what a line gets.
      assert.ok(Math.abs((Number.parseFloat(fit.ascentOverride) / 100) * scale - 0.7825) < 0.0001, `${local.name}'s ascent`);
      assert.ok(Math.abs((Number.parseFloat(fit.descentOverride) / 100) * scale - 0.2175) < 0.0001, `${local.name}'s descent`);
      assert.ok(Math.abs((Number.parseFloat(fit.lineGapOverride) / 100) * scale - 0.2) < 0.0001, `${local.name}'s line gap`);
      assert.ok(local.source.length > 0, `${local.name} doesn't say where its numbers are from`);
    }
  });

  test("names each local font by its full name and its PostScript name", () => {
    const css = emitFontFaces("/fonts/");
    assert.match(
      css,
      /@font-face \{\s+font-family: "Monaspace Fallback Menlo";\s+font-style: normal;\s+font-weight: 400;\s+src: local\("Menlo Regular"\), local\("Menlo-Regular"\);\s+size-adjust: 102\.98%;\s+ascent-override: 75\.99%;\s+descent-override: 21\.12%;\s+line-gap-override: 19\.42%;\s+\}/,
    );
    // A family name alone matches nothing in Chrome.
    for (const local of LOCAL_FONTS) for (const face of local.faces) assert.equal(face.local.length, 2, `${local.name} needs both names`);
    assert.ok(!/local\("Menlo"\)/.test(css));
    assert.match(css, /font-family: "Monaspace Fallback Menlo";\s+font-style: italic;\s+font-weight: 700;\s+src: local\("Menlo Bold Italic"\), local\("Menlo-BoldItalic"\);/);
    for (const local of LOCAL_FONTS) assert.ok(css.includes(`font-family: "Monaspace Fallback ${local.name}";`), local.name);
  });

  test("has no file of its own to fetch", () => {
    const standIns = [...emitFontFaces("/fonts/").matchAll(/@font-face \{([^}]*)\}/g)].map((match) => match[1]).filter((body) => body.includes("Monaspace Fallback"));
    assert.ok(standIns.length >= LOCAL_FONTS.length);
    for (const body of standIns) assert.ok(!body.includes("url("), "a stand-in loads a file");
  });
});

describe("the theme's font stacks", () => {
  const theme = strip(style("index.css")) + strip(style("components.css"));

  test("all end in the stand-ins", () => {
    assert.equal(theme.match(/ui-monospace, Menlo, monospace/g), null);
    const stacks = theme.match(/font-family: [^;]+;/g) ?? [];
    // The 21 type roles and the eight components that set a family of their own.
    assert.ok(stacks.length >= 29, `only ${stacks.length} stacks`);
    for (const stack of stacks) assert.match(stack, /^font-family: var\(--font-[a-z]+\), var\(--font-fallback\);$/);
    for (const alias of ["sans", "mono"]) assert.match(theme, new RegExp(`--font-${alias}: var\\(--font-neon\\), var\\(--font-fallback\\);`));
  });

  test("list the stand-ins in order, then the system's own monospace", () => {
    const fallback = theme.match(/--font-fallback: ([^;]+);/)?.[1] ?? "";
    const names = fallback.split(/,\s*/);
    assert.deepEqual(names.slice(0, LOCAL_FONTS.length), LOCAL_FONTS.map((local) => `"Monaspace Fallback ${local.name}"`));
    // A machine with none of them still gets a monospace.
    assert.deepEqual(names.slice(LOCAL_FONTS.length), ["ui-monospace", "monospace"]);
  });

  test("leave the theme with five families", () => {
    assert.deepEqual(Object.keys(readTheme().font), ["argon", "krypton", "neon", "radon", "xenon"]);
  });
});

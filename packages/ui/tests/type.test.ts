import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { emitFontFaces } from "../scripts/lib/emit-font-faces.ts";
import { fitted, LOCAL_FONTS, MONASPACE } from "../scripts/lib/font-fallbacks.ts";
import { advanceOf, featuresOf, measurements } from "../scripts/lib/font-file.ts";
import { readTheme } from "../scripts/lib/theme.ts";

const font = (name: string) => fileURLToPath(new URL(`../fonts/${name}`, import.meta.url));
const style = (name: string) => readFileSync(new URL(`../src/styles/${name}`, import.meta.url), "utf8");
const strip = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, "");

/**
 * The theme compiled by Tailwind with the classes named, as an app would get it. It is written inside the package's
 * dist folder, which git ignores, because Tailwind resolves its own import from where the stylesheet sits.
 */
function compile(classes: string): string {
  const root = fileURLToPath(new URL("..", import.meta.url));
  const folder = path.join(root, "dist", ".type-test");
  mkdirSync(folder, { recursive: true });
  try {
    writeFileSync(path.join(folder, "in.css"), `@import "tailwindcss" source(none);\n@import "../../src/styles/index.css";\n@source inline("${classes}");\n`);
    execFileSync(path.join(root, "node_modules/.bin/tailwindcss"), ["-i", path.join(folder, "in.css"), "-o", path.join(folder, "out.css")], { cwd: root, stdio: "pipe" });
    return readFileSync(path.join(folder, "out.css"), "utf8");
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

const SETS = ["ss01", "ss02", "ss03", "ss04", "ss05", "ss06", "ss07", "ss08", "ss09"];
const FAMILIES = ["argon", "krypton", "neon", "radon", "xenon"];
const compiled = compile(
  `italic not-italic hover:italic ${SETS.map((set) => `font-${set}`).join(" ")} md:font-ss02 font-ligatures font-ligatures-none ${FAMILIES.map((family) => `font-${family}`).join(" ")} md:font-krypton font-semibold font-[650]`,
);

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

  test("gives Consolas, the font every Windows has, Monaspace's width and height", () => {
    const consolas = LOCAL_FONTS.find((local) => local.name === "Consolas");
    assert.ok(consolas, "Consolas has no stand-in, so Windows 10 shows Courier New where a plain monospace stack showed Consolas");
    // 2048 units to the em and 1126 to a character, read from Consola.ttf. 0.62 / (1126 / 2048) is 1.1277.
    assert.deepEqual(fitted(consolas), { sizeAdjust: "112.77%", ascentOverride: "69.39%", descentOverride: "19.29%", lineGapOverride: "17.74%" });
    // After the newer font Windows 11 carries, and before the last resort.
    const names = LOCAL_FONTS.map((local) => local.name);
    assert.ok(names.indexOf("Cascadia Mono") < names.indexOf("Consolas") && names.indexOf("Consolas") < names.indexOf("Courier New"), names.join(", "));
    assert.deepEqual(consolas.faces.map((face) => `${face.weight} ${face.style}`), ["400 normal", "700 normal", "400 italic", "700 italic"]);
    // Its regular face has one name for both, and the rule writes it once.
    assert.match(emitFontFaces("/fonts/"), /font-family: "Monaspace Fallback Consolas";\s+font-style: normal;\s+font-weight: 400;\s+src: local\("Consolas"\);\s+size-adjust: 112\.77%;/);
    assert.match(emitFontFaces("/fonts/"), /font-family: "Monaspace Fallback Consolas";\s+font-style: italic;\s+font-weight: 700;\s+src: local\("Consolas Bold Italic"\), local\("Consolas-BoldItalic"\);/);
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
    const written = theme.match(/font-family: [^;]+;/g) ?? [];
    // The family classes take theirs from the theme by name, and end the same way.
    const classes = "font-family: --value(--font-*), var(--font-fallback);";
    assert.equal(written.filter((stack) => stack === classes).length, 1, "the family classes have no stand-in");
    const stacks = written.filter((stack) => stack !== classes);
    // The 21 type roles and the eight components that set a family of their own.
    assert.ok(stacks.length >= 29, `only ${stacks.length} stacks`);
    for (const stack of stacks) assert.match(stack, /^font-family: var\(--font-[a-z]+\), var\(--font-fallback\);$/);
    for (const alias of ["sans", "mono"]) assert.match(theme, new RegExp(`--font-${alias}: var\\(--font-neon\\), var\\(--font-fallback\\);`));
  });

  test("end in the stand-ins when a family class sets them too", () => {
    // Tailwind writes font-neon as the family alone. Text set that way had nothing to fall back on, and showed in the
    // browser's serif until Monaspace came. What counts is the last font-family in the rule: it is the one that applies.
    const last = (selector: string) => [...(compiled.match(new RegExp(`\\.${selector}\\s*\\{([^}]*)\\}`))?.[1] ?? "").matchAll(/font-family:\s*([^;]+);/g)].at(-1)?.[1];
    for (const family of FAMILIES) assert.equal(last(`font-${family}`), `var(--font-${family}), var(--font-fallback)`, `font-${family}`);
    assert.equal(last("md\\\\:font-krypton"), "var(--font-krypton), var(--font-fallback)");
    // The classes that share the name and set something else are left as they were.
    assert.equal(last("font-semibold"), undefined);
    assert.equal(last("font-\\\\[650\\\\]"), undefined);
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

describe("italics", () => {
  test("are never leaned over by the browser", () => {
    assert.match(compiled, /\bhtml\s*\{[^}]*font-synthesis-style:\s*none/);
  });

  test("take the font's own slant wherever text is emphasised, at no specificity", () => {
    assert.match(compiled, /:where\(em,\s*i,\s*cite,\s*dfn,\s*var,\s*address\)\s*\{\s*font-variation-settings:\s*"slnt" -11;?\s*\}/);
  });

  test("come with the italic utility and its variants, and go with not-italic", () => {
    assert.match(compiled, /\.italic\s*\{[^}]*font-variation-settings:\s*"slnt" -11/);
    assert.match(compiled, /\.hover\\:italic:hover\s*\{[^}]*font-variation-settings:\s*"slnt" -11/);
    assert.match(compiled, /\.not-italic\s*\{[^}]*font-variation-settings:\s*"slnt" 0/);
    // Tailwind's own halves are still there: the style a font without the axis falls back on.
    assert.match(compiled, /\.italic\s*\{[^}]*font-style:\s*italic/);
    assert.match(compiled, /\.not-italic\s*\{[^}]*font-style:\s*normal/);
  });

  test("reach text set italic by an inline style, as a highlighter writes it", () => {
    // A highlighter marks a comment with style="font-style:italic". With no faked slant, that text would stand upright.
    assert.match(compiled, /:where\(\[style\*="font-style:italic"\],\s*\[style\*="font-style: italic"\]\)\s*\{\s*font-variation-settings:\s*"slnt" -11;?\s*\}/);
  });

  test("are not declared on any font face", () => {
    // Safari ignores a slant range declared there and Chrome doubles the slant.
    assert.equal(emitFontFaces("/fonts/").match(/font-style: oblique/g), null);
  });
});

describe("the joined-symbol classes", () => {
  /** The one line every class restates, so two classes on an element, or one inside another, add up. */
  const line = `font-feature-settings: ${SETS.map((set) => `"${set}" var(--font-${set}, 0)`).join(", ")}`;
  const bodyOf = (name: string) => compiled.match(new RegExp(`\\.${name}\\s*\\{([^}]*)\\}`))?.[1] ?? "";

  test("each turn their own set on and restate all nine", () => {
    for (const set of SETS) {
      const body = bodyOf(`font-${set}`);
      assert.match(body, new RegExp(`--font-${set}:\\s*1;`), `font-${set} doesn't turn its set on`);
      assert.equal(body.match(/--font-ss\d\d:/g)?.length, 1, `font-${set} sets more than its own`);
      assert.ok(body.replace(/\s+/g, " ").includes(line), `font-${set} doesn't restate the nine`);
    }
  });

  test("have one that turns all nine on and one that turns all nine off", () => {
    for (const [name, value] of [["font-ligatures", "1"], ["font-ligatures-none", "0"]] as const) {
      const body = bodyOf(name);
      for (const set of SETS) assert.match(body, new RegExp(`--font-${set}:\\s*${value};`), `${name} leaves ${set} alone`);
      assert.ok(body.replace(/\s+/g, " ").includes(line), `${name} doesn't restate the nine`);
    }
  });

  test("take a variant like any utility", () => {
    assert.match(compiled, /\.md\\:font-ss02\s*\{[^}]*--font-ss02:\s*1;/);
  });

  test("name exactly the sets the font has", () => {
    // Read from the font itself, so a class never names a set the font lacks, and no set goes without a class.
    for (const family of ["Argon", "Krypton", "Neon", "Radon", "Xenon"]) {
      assert.deepEqual(featuresOf(font(`Monaspace${family}Variable.woff2`)).filter((feature) => /^ss\d\d$/.test(feature)), SETS, family);
    }
  });

  test("leave every set off until a class asks", () => {
    // Nothing in the theme's own rules turns one on. Code handing on what it inherits is not turning one on.
    const own = strip(style("index.css")) + strip(style("components.css"));
    assert.equal(own.replace(/@utility font-(?:ss\d\d|ligatures(?:-none)?) \{[^}]*\}/g, "").match(/font-feature-settings:(?!\s*inherit;)|--font-ss\d\d:/g), null);
  });
});

describe("code inside text", () => {
  /** Every rule for the four elements Tailwind's reset names together, in the order a browser reads them. */
  const rules = [...compiled.matchAll(/(?<![\w-])code,\s*kbd,\s*samp,\s*pre\s*\{([^}]*)\}/g)].map((match) => match[1]);

  test("takes the joined symbols and the slant of the text around it", () => {
    // Tailwind's reset sets both properties to normal on code, kbd, samp and pre, which cuts them off from a class on
    // anything above them: <pre class="font-ss01"><code> drew nothing joined, and code inside an em stood upright.
    for (const property of ["font-feature-settings", "font-variation-settings"]) {
      const said = rules.filter((body) => body.includes(`${property}:`));
      assert.ok(said.length > 0 && said[0].includes("normal"), `the reset no longer sets ${property} to normal, so this proves nothing`);
      assert.match(said[said.length - 1], new RegExp(`${property}:\\s*inherit`), `the last rule for code leaves ${property} as the reset set it`);
    }
  });
});

describe("long text", () => {
  const components = strip(style("components.css"));
  const start = style("components.css").indexOf("/* Long text");
  const prose = strip(style("components.css").slice(start, style("components.css").indexOf("Forced colours, as Windows contrast themes set them")));
  const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  test("is a section of the theme's components", () => {
    assert.ok(start > 0, "components.css has no section that opens with /* Long text");
    assert.ok(prose.includes(".prose {") && prose.includes(".prose-sm {"));
  });

  test("takes every color from a role and every family from the theme", () => {
    assert.equal(prose.match(/var\(--color-/g), null);
    const families = prose.match(/font-family: [^;]+;/g) ?? [];
    assert.ok(families.length >= 3, "long text sets no families");
    for (const family of families) assert.match(family, /^font-family: var\(--font-(?:neon|xenon|radon)\), var\(--font-fallback\);$/);
  });

  test("covers what a guide or an answer holds", () => {
    for (const part of ["h1", "h2", "h3", "h4", "p", "ul", "ol", "li", "a", "strong", "em", ":not(pre) > code", "pre", "blockquote", "hr", "table", "th", "td", "img", "[data-scroll]", "ul ul", "ol ol"]) {
      assert.ok(new RegExp(`\\.prose (?:[^{]*,\\s*\\.prose )?${escaped(part)}[\\s,{:]`).test(prose), `.prose has no rule for ${part}`);
    }
  });

  test("leaves a link or a list with a class of its own alone", () => {
    // A link with a class is a button or a tab, and a list with one is a segmented control or a grid: components, which
    // long text would otherwise recolor, underline and turn into a column with marks. Every selector that ends on a
    // link or a list says so.
    // Split at the commas between selectors, not the ones inside :is( ).
    const selectors = [...prose.matchAll(/(?:^|\})\s*([^{}@]+)\{/g)].flatMap((match) => match[1].split(/,(?![^()]*\))/).map((selector) => selector.trim()));
    const onLinksAndLists = selectors.filter((selector) => /(?:^|[\s>+~])(?:a|ul|ol)(?:[:.[][^\s>+~]*)?$/.test(selector));
    assert.ok(onLinksAndLists.length >= 10, `only ${onLinksAndLists.length} selectors end on a link or a list`);
    for (const selector of onLinksAndLists) assert.match(selector, /(?:^|[\s>+~])(?:a|ul|ol):not\(\[class\]\)(?::hover)?$/, `${selector} reaches a link or a list that has a class`);
  });

  test("leaves a pre inside a code block to the code block", () => {
    assert.match(prose, /\.prose pre:not\(\.code-block \*\) \{/);
    assert.equal(prose.match(/\.prose pre(?!:not\(\.code-block \*\))[\s,{:]/g), null, "a rule frames a pre whatever it sits in");
  });

  test("breaks a word too long for its line wherever it is", () => {
    // On the text itself, so a heading and a quote inherit it as a paragraph does.
    assert.match(prose.match(/\.prose \{([^}]*)\}/)?.[1] ?? "", /overflow-wrap: break-word;/);
  });

  test("gives a block inside a list item or a quote half the text's space", () => {
    assert.match(prose, /\.prose li > :is\(p, pre, blockquote, table, figure, div\),\s*\.prose blockquote > \* \+ :is\(p, pre, ul, ol, blockquote, table, figure, div\) \{\s*margin-top: calc\(var\(--prose-gap\) \* 0\.5\);/);
    assert.match(prose, /\.prose li > p:first-child \{\s*margin-top: 0;/);
  });

  test("has no space above its first part or below its last", () => {
    assert.match(prose, /\.prose > :first-child \{\s*margin-top: 0;\s*\}/);
    assert.match(prose, /\.prose > :last-child \{\s*margin-bottom: 0;\s*\}/);
  });

  test("has a small size that restates sizes and nothing else", () => {
    const small = prose.match(/\.prose-sm \{([^}]*)\}/)?.[1] ?? "";
    assert.ok(small.includes("--prose-body: 0.875rem;"));
    const lines = small.split(";").map((line) => line.trim()).filter(Boolean);
    for (const line of lines) assert.match(line, /^--prose-[a-z0-9-]+: /, `${line} is not a size`);
    // Every size the regular one sets, the small one sets too.
    const regular = [...(prose.match(/\.prose \{([^}]*)\}/)?.[1] ?? "").matchAll(/(--prose-[a-z0-9-]+):/g)].map((match) => match[1]);
    assert.deepEqual(lines.map((line) => line.split(":")[0]).sort(), [...regular].sort());
  });

  test("sets its headings as the type roles do", () => {
    // Each size is read from the role, so a role that changes takes the test with it until long text follows.
    const index = strip(style("index.css"));
    const regular = prose.match(/\.prose \{([^}]*)\}/)?.[1] ?? "";
    for (const heading of ["h1", "h2", "h3", "h4"]) {
      const size = index.match(new RegExp(`@utility text-${heading} \\{[^}]*?font-size: ([^;]+);`))?.[1];
      assert.ok(size, `the theme has no text-${heading} with a size`);
      assert.ok(regular.includes(`--prose-${heading}: ${size};`), `${heading} is not text-${heading}'s size, ${size}`);
      assert.match(prose, new RegExp(`\\.prose ${heading} \\{[^}]*font-size: var\\(--prose-${heading}\\);`));
    }
  });

  test("keeps a code block and inline code visible in forced colors, and focusable", () => {
    const forced = components.slice(components.indexOf("@media (forced-colors: active)"));
    const outlined = forced.match(/([^{}]*)\{\s*outline: 1px solid CanvasText;\s*outline-offset: -1px;\s*\}/)?.[1] ?? "";
    for (const selector of [".prose pre:not(.code-block *)", ".prose :not(pre) > code"]) {
      assert.ok(outlined.split(",").map((part) => part.trim()).includes(selector), `${selector} has no outline in forced colors`);
      assert.ok(forced.includes(`${selector}:focus-visible`), `${selector} loses its focus ring in forced colors`);
    }
  });
});

test("a table in long text keeps the tighter line of the small text roles", () => {
  const components = readFileSync(new URL("../src/styles/components.css", import.meta.url), "utf8");
  assert.match(components, /\.prose table \{[^}]*line-height: 1\.5;/);
});

test("a numbered list in long text leaves room for a two-digit number", () => {
  // In a monospace face "10. " is four characters wide. With less room the number hangs out past the text's edge.
  const components = readFileSync(new URL("../src/styles/components.css", import.meta.url), "utf8");
  assert.match(components, /\.prose ol:not\(\[class\]\) \{[^}]*padding-left: 4ch;/);
});

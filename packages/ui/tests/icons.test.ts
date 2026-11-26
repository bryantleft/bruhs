import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { describe, test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { emitIcons, phosphorDir } from "../scripts/lib/emit-icons.ts";
import { emitIconsModule } from "../scripts/lib/emit-icons-module.mjs";
import iconsPlugin, { iconPlugin } from "../src/lib/icons/plugin.mjs";
import { loadTables } from "../src/lib/icons/load.mjs";
import { dataUrl, drawingOf, namesOf, svgOf } from "../src/lib/icons/table.mjs";
import { compile } from "./compile.ts";

const file = (name: string) => fileURLToPath(new URL(`../src/lib/icons/${name}`, import.meta.url));
const tables = loadTables();
const { phosphor, core } = tables;

test("the table is what Phosphor 2.1.1 ships", () => {
  // Phosphor's exports don't name its package.json, so the package is found by its folder.
  assert.equal(JSON.parse(readFileSync(`${phosphorDir()}/package.json`, "utf8")).version, "2.1.1");
  assert.equal(readFileSync(file("phosphor.json"), "utf8"), emitIcons(phosphorDir()));
});

test("it holds 1,512 icons, each in three cuts", () => {
  assert.equal(Object.keys(phosphor).length, 1512);
  for (const [name, cuts] of Object.entries(phosphor)) {
    assert.equal(cuts.length, 3, name);
    for (const cut of cuts) assert.ok(cut.length >= 1 && cut.every((d) => /^[Mm][\d\s.,a-zA-Z-]+$/.test(d)), `${name} has a cut that is not path data`);
  }
  assert.deepEqual(Object.keys(phosphor), Object.keys(phosphor).toSorted());
});

test("a drawing with several paths keeps them all", () => {
  // Eight fill cuts are drawn in more than one path.
  assert.equal(Object.values(phosphor).filter(([, , fill]) => fill.length > 1).length, 8);
});

test("no name ends in -fill, so the fill class can't be mistaken for a name", () => {
  assert.deepEqual(Object.keys(phosphor).filter((name) => name.endsWith("-fill") || /\/|\s/.test(name)), []);
});

test("the core list is the design's 47, each in the table, each with a symbol", () => {
  const design: [string, string, string][] = JSON.parse(readFileSync(new URL("../../../docs/superpowers/specs/2026-11-25-fonts-and-icons/core-icons.json", import.meta.url), "utf8"));
  assert.deepEqual(core, Object.fromEntries(design.map(([name, symbol]) => [name, symbol]).toSorted(([a], [b]) => a.localeCompare(b))));
  assert.equal(Object.keys(core).length, 47);
  for (const name of Object.keys(core)) assert.ok(name in phosphor, `${name} is not a Phosphor icon`);
});

test("a Phosphor drawing is bold at 16 and regular above, and fill when asked", () => {
  // Read from Phosphor's table alone: with Bruhs' own beside it, a core icon has a drawing of its own at each size.
  const theirs = { phosphor, bruhs: {} };
  assert.deepEqual(drawingOf(theirs, "copy"), { box: 256, paths: phosphor.copy[0] });
  assert.deepEqual(drawingOf(theirs, "copy", 20), { box: 256, paths: phosphor.copy[1] });
  assert.deepEqual(drawingOf(theirs, "copy", 24), { box: 256, paths: phosphor.copy[1] });
  assert.deepEqual(drawingOf(theirs, "copy", 16, true), { box: 256, paths: phosphor.copy[2] });
  assert.equal(drawingOf(theirs, "no-such-icon"), undefined);
  // An icon outside the core list is Phosphor's whichever tables are read.
  assert.deepEqual(drawingOf(tables, "acorn", 24), { box: 256, paths: phosphor.acorn[1] });
});

test("a Bruhs drawing wins at the sizes it has, and Phosphor keeps the rest", () => {
  const mixed = { ...tables, bruhs: { copy: { "16": ["M1 1h14v14H1z"], "fill-20": ["M2 2h16v16H2z"] }, bruh: { "16": ["M0 0h16v16H0z"] } } };
  assert.deepEqual(drawingOf(mixed, "copy"), { box: 16, paths: ["M1 1h14v14H1z"] });
  assert.deepEqual(drawingOf(mixed, "copy", 20), { box: 256, paths: phosphor.copy[1] });
  assert.deepEqual(drawingOf(mixed, "copy", 20, true), { box: 20, paths: ["M2 2h16v16H2z"] });
  // A name only Bruhs has is an icon at the sizes it was drawn for, and nothing at the others.
  assert.deepEqual(drawingOf(mixed, "bruh"), { box: 16, paths: ["M0 0h16v16H0z"] });
  assert.equal(drawingOf(mixed, "bruh", 24), undefined);
  assert.ok(namesOf(mixed).includes("bruh") && namesOf(mixed).includes("copy"));
});

test("an SVG of a drawing holds every path", () => {
  assert.equal(svgOf({ box: 16, paths: ["M1 1h2", "M3 3h2"] }), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><path d="M1 1h2"/><path d="M3 3h2"/></svg>');
});

test("the functions a page takes come from a file that can't read a disk", () => {
  // A page imports svgOf and dataUrl from table.mjs. While the loader lived there too, a site's bundler followed its
  // file read and shipped every file in the folder, the 1.8 MB table among them. The loader is load.mjs's alone.
  const pure = readFileSync(file("table.mjs"), "utf8");
  assert.doesNotMatch(pure, /^import |process\.|import\.meta|node:/m);
  assert.match(readFileSync(file("load.mjs"), "utf8"), /^import \{ readFileSync \} from "node:fs";$/m);
  assert.deepEqual(Object.keys(tables), ["phosphor", "bruhs", "core"]);
});

test("Phosphor's license ships beside the table", () => {
  assert.match(readFileSync(file("LICENSE-phosphor.txt"), "utf8"), /^MIT License\s+Copyright \(c\) 2023 Phosphor Icons/);
});

describe("a class for an icon", () => {
  const compiled = compile("icon-copy icon-copy/20 icon-copy/24 icon-acorn icon-acorn/20 icon-acorn/24 icon-star-fill icon-star-fill/24 hover:icon-x before:icon-copy icon-no-such-thing icon-copy/18 icon-copy/[18px] size-3.5");
  const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
  /** A class's rule as Tailwind wrote it, from its opening brace to the one that closes it, rules nested in it included. */
  function ruleOf(name: string): string {
    const open = compiled.search(new RegExp(`\\.${escaped(name.replace("/", "\\/").replace(":", "\\:"))}(?::hover|::before)? \\{`));
    assert.ok(open >= 0, `${name} compiled to nothing`);
    const from = compiled.indexOf("{", open);
    let depth = 0;
    for (let at = from; at < compiled.length; at++) {
      if (compiled[at] === "{") depth += 1;
      else if (compiled[at] === "}" && --depth === 0) return compiled.slice(from + 1, at);
    }
    throw new Error(`${name}'s rule never closes`);
  }
  /**
   * What a class sets on its element outright, and what it sets in a layer of its own inside the utilities' layer. A
   * layer inside another gives way to everything the outer layer says itself, so any utility outranks what is in it.
   */
  const own = (name: string) => ruleOf(name).replace(/@layer icon-defaults \{[^}]*\}/, "").replace(/@media \(forced-colors: active\) \{[^}]*\}/, "");
  const yielding = (name: string) => ruleOf(name).match(/@layer icon-defaults \{([^}]*)\}/)?.[1] ?? "";
  const forced = (name: string) => ruleOf(name).match(/@media \(forced-colors: active\) \{([^}]*)\}/)?.[1] ?? "";
  const maskOf = (name: string, size: 16 | 20 | 24 = 16, fill = false) => {
    const drawing = drawingOf(tables, name, size, fill);
    assert.ok(drawing, `${name} has no drawing`);
    return dataUrl(svgOf(drawing));
  };

  test("an icon is a mask of its drawing, filled with the text's color", () => {
    const rule = own("icon-copy");
    assert.match(rule, /background-color: currentColor;/i);
    assert.ok(rule.includes(`mask: ${maskOf("copy")} center / 100% 100% no-repeat;`), "the mask is not the bold drawing, whole and once");
  });

  test("what an author may want to change sits in a layer under the utilities, so hidden, block or a size on the same element wins", () => {
    // Shown as a box of its own, on the middle of a line, never shrinking in a row narrower than its content. Each of
    // these is a default: a utility for the same property outranks it whatever order the two compile in.
    const defaults = yielding("icon-copy");
    for (const declaration of ["display: inline-block;", "flex-shrink: 0;", "vertical-align: middle;", "width: 1rem;", "height: 1rem;"]) assert.ok(defaults.includes(declaration), `${declaration} is not among the icon's defaults`);
    assert.doesNotMatch(own("icon-copy"), /(?:^|[\s;])(?:display|flex-shrink|vertical-align|width|height):/, "a default is set where a utility can't outrank it");
    // The layer is written inside the rule, so it lands inside whatever layer the rule is in: the utilities' here.
    assert.ok(compiled.indexOf("@layer utilities {") < compiled.indexOf("@layer icon-defaults {"), "the defaults are not inside the utilities' layer");
    assert.doesNotMatch(compiled, /^@layer icon-defaults/m, "the defaults have a layer at the top, which would outrank the utilities");
  });

  test("an icon on a pseudo-element has its box too", () => {
    // A selector that ends in ::before can't go inside :where(), so defaults written that way never reached one, and an
    // icon in a ::before drew nothing. A layer has no such limit.
    const rule = ruleOf("before:icon-copy");
    assert.ok(rule.includes(`mask: ${maskOf("copy")} center / 100% 100% no-repeat;`));
    for (const declaration of ["display: inline-block;", "width: 1rem;", "height: 1rem;"]) assert.ok(yielding("before:icon-copy").includes(declaration), `${declaration} doesn't reach an icon in a ::before`);
    assert.doesNotMatch(compiled, /:where\(&\)|:where\(\)/, "an icon still writes a default under :where()");
  });

  test("it survives forced colors and print", () => {
    // A background is repainted as the page in forced colors, and left out of print, unless the element says otherwise.
    assert.match(own("icon-copy"), /forced-color-adjust: preserve-parent-color;/);
    assert.match(own("icon-copy"), /print-color-adjust: exact;/);
  });

  test("an icon with a color class of its own takes the forced color too", () => {
    // preserve-parent-color hands down the color forced on the parent only while the icon's own color is inherited.
    // icon-x text-fg-tertiary sets one, and it would stay as written, dim on whatever the system painted behind it.
    for (const name of ["icon-copy", "icon-star-fill/24", "before:icon-copy"]) assert.match(forced(name), /^\s*color: inherit !important;\s*$/, `${name} keeps a color of its own in forced colors`);
    // Under a variant that is itself a media query, Tailwind writes the same two rules beside the icon's, inside it.
    assert.match(compiled, /@media \(forced-colors: active\) \{\s*\.hover\\:icon-x:hover \{\s*color: inherit !important;\s*\}/);
    assert.match(compiled, /@layer icon-defaults \{\s*\.hover\\:icon-x:hover \{\s*display: inline-block;/);
  });

  test("the size picks the cut: bold at 16, regular at 20 and 24", () => {
    // On an icon Phosphor draws. A Bruhs drawing has one of its own for each size, on a grid of that size.
    for (const icon of ["acorn", "copy"]) {
      for (const [suffix, rem, size] of [["", "1rem", 16], ["/20", "1.25rem", 20], ["/24", "1.5rem", 24]] as const) {
        const name = `icon-${icon}${suffix}`;
        assert.ok(own(name).includes(maskOf(icon, size)), `${name} is not the right cut`);
        assert.match(yielding(name), new RegExp(`width: ${escaped(rem)};\\s*height: ${escaped(rem)};\\s*$`), name);
      }
    }
    assert.ok(own("icon-acorn").includes(dataUrl(svgOf({ box: 256, paths: phosphor.acorn[0] }))), "icon-acorn is not Phosphor's bold cut");
    assert.notEqual(maskOf("acorn", 16), maskOf("acorn", 20));
    assert.equal(maskOf("acorn", 20), maskOf("acorn", 24));
  });

  test("its own size gives way, so a size utility on the same element wins", () => {
    // The width and the height sit in the layer and nowhere else, whatever order the two classes compile in.
    for (const name of ["icon-copy", "icon-copy/24", "icon-star-fill"]) assert.doesNotMatch(own(name), /(?:^|[\s;])(?:width|height):/, `${name} sets a size a utility can't outrank`);
    assert.match(compiled, /\.size-3\\\.5 \{\s*width: calc\(var\(--spacing\) \* 3\.5\);/);
  });

  test("fill is the fill cut, at any size", () => {
    assert.ok(own("icon-star-fill").includes(maskOf("star", 16, true)));
    assert.ok(own("icon-star-fill/24").includes(maskOf("star", 24, true)));
    assert.match(yielding("icon-star-fill/24"), /width: 1\.5rem;/);
  });

  test("a variant works as on any utility", () => {
    assert.ok(ruleOf("hover:icon-x").includes(maskOf("x")));
  });

  test("a name every JavaScript object already has is no icon, and stops no build", () => {
    // A table is an object, and an object answers to constructor and toString. Written in brackets, such a name reaches
    // the plugin as it is, and the plugin read a function where it expected a drawing and threw.
    for (const name of ["constructor", "toString", "valueOf", "hasOwnProperty", "__proto__"]) {
      assert.equal(drawingOf(tables, name), undefined, name);
      assert.equal(drawingOf({ phosphor: tables.phosphor, bruhs: {} }, name, 24, true), undefined, name);
    }
    const css = compile("icon-constructor icon-[constructor] icon-[toString] icon-[valueOf]/24 icon-[__proto__] icon-toString-fill");
    assert.doesNotMatch(css, /\.icon-/);
  });

  test("a name that is no icon, and a size that is no size, compile to nothing", () => {
    assert.ok(!compiled.includes("icon-no-such-thing"));
    assert.ok(!compiled.includes("icon-copy\\/18"), "a size the set has no cut for made a class");
    assert.ok(!compiled.includes("18px"), "a size in brackets made a class");
  });

  test("a stylesheet holds the icons it was asked for and no others", () => {
    assert.deepEqual([...new Set(compiled.match(/\.(?:(?:hover|before)\\:)?icon-[a-z0-9-]+(?:\\\/\d+)?/g))].sort(), [".before\\:icon-copy", ".hover\\:icon-x", ".icon-acorn", ".icon-acorn\\/20", ".icon-acorn\\/24", ".icon-copy", ".icon-copy\\/20", ".icon-copy\\/24", ".icon-star-fill", ".icon-star-fill\\/24"]);
    // Ten icons cost ten drawings, not the table.
    const bare = compile("size-3.5");
    assert.ok(compiled.length - bare.length < 14_000, `ten icons added ${compiled.length - bare.length} bytes`);
  });

  test("a multi-path drawing is masked with every path", () => {
    const [name, cuts] = Object.entries(phosphor).find(([, [, , fill]]) => fill.length > 1) ?? [];
    assert.ok(name && cuts);
    const css = compile(`icon-${name}-fill`);
    for (const d of cuts[2]) assert.ok(css.includes(d.replace(/"/g, "'")), `${name}'s fill cut lost a path`);
  });

  test("a Bruhs drawing is the mask where it exists, on its own grid, and a size it lacks makes no class", () => {
    const mixed = { ...tables, bruhs: { copy: { "16": ["M1 1h14v14H1z"] }, bruh: { "16": ["M0 0h16v16H0z"], "20": ["M0 0h20v20H0z"] }, "bruh-two": { "16": ["M0 0h16v16H0z"], "fill-16": ["M2 2h12v12H2z"] } } };
    // The plugin's own function, given other tables, and asked the way Tailwind asks.
    const calls: { utilities: Record<string, (value: string, extra: { modifier: string | null }) => Record<string, unknown>>; options: { values: Record<string, string>; modifiers: Record<string, string> } }[] = [];
    iconPlugin(mixed)({ matchUtilities: (utilities: never, options: never) => calls.push({ utilities, options }) });
    assert.equal(calls.length, 1);
    const [{ utilities, options }] = calls;
    assert.deepEqual(options.modifiers, { 20: "20", 24: "24" });
    assert.ok("bruh" in options.values && "copy" in options.values && "x-fill" in options.values);
    // A name that is Bruhs' alone has a fill class only when a fill cut was drawn for it. Phosphor's stands behind copy.
    assert.ok(!("bruh-fill" in options.values) && "bruh-two-fill" in options.values && "copy-fill" in options.values);
    assert.ok(String(utilities.icon("bruh-two-fill", { modifier: null }).mask).includes("M2 2h12v12H2z"));
    assert.equal(utilities.icon("copy", { modifier: null }).mask, `${dataUrl(svgOf({ box: 16, paths: ["M1 1h14v14H1z"] }))} center / 100% 100% no-repeat`);
    assert.ok(String(utilities.icon("copy", { modifier: "20" }).mask).includes(phosphor.copy[1][0]), "Phosphor does not keep the size Bruhs did not draw");
    assert.ok(String(utilities.icon("bruh", { modifier: "20" }).mask).includes("M0 0h20v20H0z"));
    // Nothing declared: Tailwind then writes no rule.
    assert.deepEqual(utilities.icon("bruh", { modifier: "24" }), {});
    assert.deepEqual(utilities.icon("bruh-fill", { modifier: null }), {});
    assert.deepEqual(utilities.icon("copy", { modifier: "18" }), {});
  });

  test("the plugin the theme loads is that function on the package's own tables", () => {
    const calls: { values: Record<string, string> }[] = [];
    iconsPlugin({ matchUtilities: (_: never, options: never) => calls.push(options) });
    // Each of Phosphor's 1,512 and its fill cut, and the sixteen that are Bruhs' alone, which have no fill cut.
    assert.equal(Object.keys(calls[0].values).length, 1512 * 2 + 16);
    assert.ok("lock-fill" in calls[0].values && "bruh" in calls[0].values && !("bruh-fill" in calls[0].values));
  });

  test("the theme loads the plugin itself, so an app adds no line for icons", () => {
    assert.match(readFileSync(new URL("../src/styles/index.css", import.meta.url), "utf8"), /^@plugin "\.\.\/lib\/icons\/plugin\.mjs";$/m);
  });
});

describe("the core icons, for a canvas", () => {
  const camel = (name: string) => name.replace(/-([a-z0-9])/g, (_, letter: string) => letter.toUpperCase());
  const source = () => readFileSync(file("index.ts"), "utf8");

  test("the module has one export for each core icon, and nothing else from the table", async () => {
    const module: Record<string, unknown> = await import("../src/lib/icons/index.ts");
    assert.deepEqual(Object.keys(module).filter((key) => key !== "icon" && key !== "CORE_ICONS").toSorted(), Object.keys(core).map(camel).toSorted());
    assert.deepEqual(module.CORE_ICONS, Object.keys(core));
  });

  test("icon() gives a drawing for a size and a cut", async () => {
    const { icon, lock, x } = await import("../src/lib/icons/index.ts");
    assert.deepEqual(icon(lock), drawingOf(tables, "lock"));
    assert.deepEqual(icon(lock, { size: 20 }), drawingOf(tables, "lock", 20));
    assert.deepEqual(icon(lock, { size: 24 }), drawingOf(tables, "lock", 24));
    assert.deepEqual(icon(lock, { fill: true }), drawingOf(tables, "lock", 16, true));
    assert.deepEqual(icon(lock, { size: 24, fill: true }), drawingOf(tables, "lock", 24, true));
    assert.deepEqual(icon(x), drawingOf(tables, "x"));
  });

  test("the module on disk is what the tables give", () => {
    assert.equal(source(), emitIconsModule(tables));
  });

  test("a drawing shared by two sizes is written once", () => {
    // Phosphor's fill cut serves all three sizes. Written out for each, an importer would carry it three times over.
    assert.equal(source().split(JSON.stringify(tables.phosphor.copy[2][0])).length - 1, 1, "copy's fill cut is written more than once");
    // And its regular cut serves 20 and 24, shown on tables with no drawing of Bruhs' own.
    const theirs = emitIconsModule({ ...tables, bruhs: {} });
    for (const cut of [1, 2] as const) assert.equal(theirs.split(JSON.stringify(tables.phosphor.copy[cut][0])).length - 1, 1, `copy's cut ${cut} is written more than once`);
  });

  test("each icon is a constant of its own, so a bundler can drop the ones an app doesn't import", () => {
    // No table object, no lookup by name: an import of one icon must not reach the others.
    assert.equal(source().match(/^export const [a-zA-Z0-9]+: Icon = /gm)?.length, Object.keys(core).length);
    assert.doesNotMatch(source(), /Record<string, Icon>|\[name\]/);
    assert.ok(source().length < 120_000, `the module is ${source().length} bytes`);
  });

  test("a drawing with several paths comes out of icon() whole", async () => {
    // No core icon has one today, so the module is written for tables in which one does, as a drawing of Bruhs' own may.
    const two = ["M3 7h10v7H3z", "M5 7V5a3 3 0 0 1 6 0v2"];
    const three = ["M1 1h2", "M3 3h2", "M5 5h2"];
    // In dist, which git ignores, and inside the package, so Node reads the TypeScript as it does the real module.
    mkdirSync(fileURLToPath(new URL("../dist", import.meta.url)), { recursive: true });
    const folder = mkdtempSync(fileURLToPath(new URL("../dist/.module-", import.meta.url)));
    try {
      writeFileSync(`${folder}/index.ts`, emitIconsModule({ ...tables, bruhs: { lock: { "16": two, "fill-16": three } } }));
      const module = await import(pathToFileURL(`${folder}/index.ts`).href);
      assert.deepEqual(module.icon(module.lock), { box: 16, paths: two });
      assert.deepEqual(module.icon(module.lock, { fill: true }), { box: 16, paths: three });
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  });

  test("a Bruhs drawing of a core icon is what the module carries at the sizes it has", () => {
    const mixed = { ...tables, bruhs: { lock: { "16": ["M3 7h10v7H3z"] } } };
    const text = emitIconsModule(mixed);
    assert.match(text, /\{ box: 16, paths: \["M3 7h10v7H3z"\] \}/);
    assert.ok(text.includes(JSON.stringify(tables.phosphor.lock[1][0])), "Phosphor does not keep lock at 20 and 24");
    assert.ok(!text.includes(JSON.stringify(tables.phosphor.lock[0][0])), "Phosphor's bold lock is still carried, though nothing draws it");
  });
});

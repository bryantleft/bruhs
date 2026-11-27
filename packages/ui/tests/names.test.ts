/**
 * The names the theme takes in 0.8.0. A class the theme defines lands on any element that carries its name, so an app
 * in this repository must not already have a class of its own by one of them, unless it takes the theme without its
 * component classes.
 */
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, test } from "node:test";
import { fileURLToPath } from "node:url";

/** Every class this project adds. The second plan's are here from the start, so an app is told once. */
export const NEW_CLASSES = [
  ...["badge", "badge-outline", "link", "link-quiet", "field", "field-help", "field-error", "input-sm"],
  ...["select", "select-sm", "checkbox", "radio", "toggle", "choice"],
  ...["tabs", "tab", "table", "table-hover", "table-compact", "breadcrumb", "disclosure", "disclosure-group"],
  ...["alert", "alert-title", "toast", "toaster", "progress", "meter", "skeleton"],
  ...["palette", "palette-field", "palette-list", "palette-heading", "palette-status", "palette-keys", "sheet"],
  // Utilities, which an app could have named a class of its own after: apps/www had `.animate-fade-in`.
  ...["fade", "rise", "drop", "pop"].flatMap((name) => [`animate-${name}-in`, `animate-${name}-out`]),
] as const;

const apps = fileURLToPath(new URL("../../../apps", import.meta.url));
const SOURCES = ["src", "app", "native-web"];
const SKIP = new Set(["node_modules", "dist", "build", ".astro", ".output", ".vercel", ".react-router"]);
const READ = new Set([".css", ".astro", ".tsx", ".ts"]);

function filesOf(folder: string): string[] {
  if (!existsSync(folder)) return [];
  return readdirSync(folder).flatMap((name) => {
    const file = path.join(folder, name);
    if (SKIP.has(name)) return [];
    if (statSync(file).isDirectory()) return filesOf(file);
    return READ.has(path.extname(name)) ? [file] : [];
  });
}

/**
 * The names a file writes a rule for. In a stylesheet, and in a page's own style block, that is the class anywhere in
 * a selector: `.link`, `a.link:hover`, `:is(.link)`, `&.link`. In a script it is the class at the start of a
 * selector alone, as a stylesheet written out in a string has it: `item.link` there is a property of an object.
 *
 * A use in a class list is not looked for. An app that takes one of the theme's classes names it on purpose, and a
 * use that came before the class can't be told from one that came after.
 */
function defined(text: string, extension: string): string[] {
  const withoutComments = (css: string): string => css.replace(/\/\*[\s\S]*?\*\//g, "");
  // A dot and the name, then nothing that ends a declaration before the brace that opens the rule.
  const anywhere = (css: string): string[] => NEW_CLASSES.filter((name) => new RegExp(`\\.${name}(?![\\w-])[^{};]*\\{`).test(css));
  if (extension === ".css") return anywhere(withoutComments(text));
  if (extension === ".astro") return anywhere([...text.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g)].map((match) => withoutComments(match[1])).join("\n"));
  const plain = withoutComments(text);
  return NEW_CLASSES.filter((name) => new RegExp(`(?:^|[\\s,{}>+~])\\.${name}(?![\\w-])[^{};]*\\{`, "m").test(plain));
}

describe("how a rule of an app's own is found", () => {
  test("a stylesheet's rule is found however its selector names the class", () => {
    for (const css of [".link { color: red }", "a.link:hover { color: red }", ":is(.link, .more) { color: red }", ".card {\n  &.link { color: red }\n}", "nav :not(.link) > a { color: red }", ".map .link,\n.list .item { color: red }"]) {
      assert.deepEqual(defined(css, ".css"), ["link"], css);
    }
  });
  test("a longer name, a value and a comment are not a rule for it", () => {
    for (const css of [".link-button { color: red }", ".linked { color: red }", ".a { background: url(img.link) }", "/* .link { } */ .a { color: red }", ".a { color: red }\n@import \"x.link\";"]) {
      assert.deepEqual(defined(css, ".css"), [], css);
    }
  });
  test("a page's own style block is read as a stylesheet, and its script is not", () => {
    assert.deepEqual(defined('---\nconst go = (a) => { if (a.link) { return a.link; } };\n---\n<a class="x">y</a>\n<style>\n  a.toggle { color: red }\n</style>', ".astro"), ["toggle"]);
    // A script file holds no rules unless it writes one out as a stylesheet would, at the start of a selector.
    assert.deepEqual(defined("if (item.link) { open(item.link); }", ".ts"), []);
    assert.deepEqual(defined("const css = `\n.badge { color: red }`;", ".ts"), ["badge"]);
  });
});

describe("the names the theme takes", () => {
  // The site is the theme's own showcase and moves with it. It is held by its own tests.
  const folders = readdirSync(apps).filter((name) => name !== "design" && statSync(path.join(apps, name)).isDirectory());

  test("no app has a class of its own by one of them, unless it takes the theme without its components", () => {
    const clashes: string[] = [];
    for (const app of folders) {
      const files = SOURCES.flatMap((source) => filesOf(path.join(apps, app, source)));
      const sheets = files.filter((file) => file.endsWith(".css")).map((file) => readFileSync(file, "utf8"));
      const withoutComponents = sheets.some((css) => css.includes("@bruhs/theme/styles/base.css")) && !sheets.some((css) => css.includes("@bruhs/theme/styles/index.css"));
      if (withoutComponents) continue;
      for (const file of files) for (const name of defined(readFileSync(file, "utf8"), path.extname(file))) clashes.push(`${path.relative(apps, file)}: .${name}`);
    }
    assert.deepEqual(clashes, []);
  });

  test("the theme's own site has no class of its own by one of them: its phone sheet is the theme's sheet now", () => {
    // It was left out while its `.sheet` was the one the theme took its own from.
    const files = SOURCES.flatMap((source) => filesOf(path.join(apps, "design", source)));
    assert.ok(files.length > 50, `only ${files.length} of the site's files were read`);
    assert.deepEqual(files.flatMap((file) => defined(readFileSync(file, "utf8"), path.extname(file)).map((name) => `${path.relative(apps, file)}: .${name}`)), []);
  });

  test("Outside's site, which has classes of its own by four of the theme's names, takes the theme without its components", () => {
    const css = readFileSync(path.join(apps, "outside-site/src/styles/global.css"), "utf8");
    assert.match(css, /^@import "@bruhs\/theme\/styles\/base\.css";$/m);
    assert.doesNotMatch(css, /@bruhs\/theme\/styles\/index\.css/);
  });
});

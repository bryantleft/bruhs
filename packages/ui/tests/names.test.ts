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

/** The names a file writes a rule for: `.link {`, `.link:hover {`, `.map .link {`. Not `a.link`, and not a use in a class list. */
function defined(text: string): string[] {
  const plain = text.replace(/\/\*[\s\S]*?\*\//g, "");
  return NEW_CLASSES.filter((name) => new RegExp(`(?:^|[\\s,{}>+~])\\.${name}(?![\\w-])[^{};]*\\{`, "m").test(plain));
}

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
      for (const file of files) for (const name of defined(readFileSync(file, "utf8"))) clashes.push(`${path.relative(apps, file)}: .${name}`);
    }
    assert.deepEqual(clashes, []);
  });

  test("Outside's site, which has classes of its own by four of the theme's names, takes the theme without its components", () => {
    const css = readFileSync(path.join(apps, "outside-site/src/styles/global.css"), "utf8");
    assert.match(css, /^@import "@bruhs\/theme\/styles\/base\.css";$/m);
    assert.doesNotMatch(css, /@bruhs\/theme\/styles\/index\.css/);
  });
});

import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));

/**
 * The theme compiled by Tailwind with the classes named, as an app would get it. It is written in a folder of its own
 * inside the package's dist folder, which git ignores: Tailwind resolves its own import from where the stylesheet sits,
 * and test files run side by side.
 *
 * `css` is added after the theme's import, and `files` are written beside the stylesheet first, for a test that brings a
 * plugin of its own. `sheet` picks the whole theme or the one without its component classes.
 */
export function compile(classes: string, { css = "", files = {}, sheet = "index" }: { css?: string; files?: Record<string, string>; sheet?: "index" | "base" } = {}): string {
  mkdirSync(path.join(root, "dist"), { recursive: true });
  const folder = mkdtempSync(path.join(root, "dist", ".compile-"));
  try {
    for (const [name, content] of Object.entries(files)) writeFileSync(path.join(folder, name), content);
    writeFileSync(path.join(folder, "in.css"), `@import "tailwindcss" source(none);\n@import "../../src/styles/${sheet}.css";\n${css}\n@source inline("${classes}");\n`);
    execFileSync(path.join(root, "node_modules/.bin/tailwindcss"), ["-i", path.join(folder, "in.css"), "-o", path.join(folder, "out.css")], { cwd: root, stdio: "pipe" });
    return readFileSync(path.join(folder, "out.css"), "utf8");
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

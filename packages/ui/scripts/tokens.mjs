#!/usr/bin/env node
/**
 * bruhs-theme-tokens — writes each form of the bruhs tokens from the theme's stylesheet (src/styles/index.css) and
 * its role table (src/lib/semantic.ts).
 *
 *   bruhs-theme-tokens roles-css [file]   the roles as CSS variables (default: src/styles/roles.css in the package)
 *   bruhs-theme-tokens json [file]        every token as JSON (default: src/lib/tokens.json in the package)
 *   bruhs-theme-tokens swift <file>       colours, roles, radii and motion for native Mac apps
 *   bruhs-theme-tokens palette-ts <file>  the palette as sRGB hex in a TypeScript module, for React Native
 *
 * Add --check to leave the file alone and fail if it differs from what the tokens produce.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { emitPaletteTs } from "./lib/emit-palette-ts.ts";
import { emitRolesCss } from "./lib/emit-roles-css.ts";
import { emitSwift } from "./lib/emit-swift.ts";
import { emitTokensJson } from "./lib/emit-tokens-json.ts";
import { assertRolesExist } from "./lib/roles.ts";
import { readTheme } from "./lib/theme.ts";
import { writeOrCheck } from "./lib/write.ts";

const inPackage = (file) => fileURLToPath(new URL(`../${file}`, import.meta.url));

const version = () => JSON.parse(readFileSync(inPackage("package.json"), "utf8")).version;

/** Each target's writer, and the file it writes when none is named. */
const TARGETS = {
  "roles-css": { emit: () => emitRolesCss(), file: inPackage("src/styles/roles.css") },
  json: { emit: (theme) => emitTokensJson(theme, version()), file: inPackage("src/lib/tokens.json") },
  swift: { emit: (theme) => emitSwift(theme) },
  "palette-ts": { emit: (theme) => emitPaletteTs(theme) },
};

const [target, ...rest] = process.argv.slice(2);
const check = rest.includes("--check");
// Anything else that starts with a dash is a flag this command doesn't have, never the file: a mistyped --check
// would otherwise be written as a file and pass.
const unknown = rest.some((arg) => arg.startsWith("-") && arg !== "--check");
const named = rest.find((arg) => !arg.startsWith("-"));
const spec = TARGETS[target];
const file = named ?? spec?.file;
if (!spec || !file || unknown || rest.length > (named ? 1 : 0) + (check ? 1 : 0)) {
  console.error(
    [
      "usage: bruhs-theme-tokens <target> [file] [--check]",
      "  roles-css [file]   the roles as CSS variables (default: src/styles/roles.css in the package)",
      "  json [file]        every token as JSON (default: src/lib/tokens.json in the package)",
      "  swift <file>       colours, roles, radii and motion for native Mac apps",
      "  palette-ts <file>  the palette as sRGB hex in a TypeScript module, for React Native",
    ].join("\n"),
  );
  process.exit(2);
}

const theme = readTheme();
assertRolesExist(theme);
const shown = path.relative(process.cwd(), path.resolve(file)) || file;
// The hint is run from the repository root, like the paths in each app's check script.
const regenerate = `node packages/ui/scripts/tokens.mjs ${target}${named ? ` ${named}` : ""}`;
writeOrCheck(file, spec.emit(theme), check, regenerate);
console.log(check ? `bruhs-theme-tokens: ${shown} matches the tokens` : `bruhs-theme-tokens: wrote ${shown}`);

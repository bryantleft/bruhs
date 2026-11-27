#!/usr/bin/env node
/**
 * bruhs-theme-tokens — writes each form of the bruhs tokens from the theme's stylesheet (src/styles/base.css), its
 * role table (src/lib/semantic.ts), its font files (fonts/) and, in a checkout, the icon set it pins.
 *
 *   bruhs-theme-tokens roles-css [file]   the roles as CSS variables (default: src/styles/roles.css in the package)
 *   bruhs-theme-tokens json [file]        every token as JSON (default: src/lib/tokens.json in the package)
 *   bruhs-theme-tokens fonts-css [file]   every @font-face rule, loading from /fonts/ (default: src/styles/fonts.css)
 *   bruhs-theme-tokens fonts-bundle-css [file]  the same, loading from ./fonts/ (default: src/styles/fonts-bundle.css)
 *   bruhs-theme-tokens icons [file]       every Phosphor icon's drawing (default: src/lib/icons/phosphor.json). In a
 *                                         checkout only: it reads the @phosphor-icons/core development dependency
 *   bruhs-theme-tokens icons-own [file]   Bruhs' own drawings, run at each size (default: src/lib/icons/bruhs.json)
 *   bruhs-theme-tokens icons-module [file]  the core icons as a module, for a canvas (default: src/lib/icons/index.ts)
 *   bruhs-theme-tokens swift <file>       colours, roles, radii and motion for native Mac apps
 *   bruhs-theme-tokens palette-ts <file>  the palette as sRGB hex in a TypeScript module, for React Native
 *   bruhs-theme-tokens react-native <file>  the palette, the roles in each appearance, radii, motion and fonts, for
 *                                         React Native
 *
 * Add --check to leave the file alone and fail if it differs from what the tokens produce.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadTables } from "../src/lib/icons/load.mjs";
import { emitIconsModule } from "./lib/emit-icons-module.mjs";
import { load } from "./load.mjs";

const { emitFontFaces } = await load("scripts/lib/emit-font-faces");
const { emitIcons, phosphorDir } = await load("scripts/lib/emit-icons");
const { emitOwnIcons } = await load("scripts/lib/emit-own-icons");
const { emitPaletteTs } = await load("scripts/lib/emit-palette-ts");
const { emitReactNative } = await load("scripts/lib/emit-react-native");
const { emitRolesCss } = await load("scripts/lib/emit-roles-css");
const { emitSwift } = await load("scripts/lib/emit-swift");
const { emitTokensJson } = await load("scripts/lib/emit-tokens-json");
const { assertRolesExist } = await load("scripts/lib/roles");
const { readTheme } = await load("scripts/lib/theme");
const { writeOrCheck } = await load("scripts/lib/write");

const inPackage = (file) => fileURLToPath(new URL(`../${file}`, import.meta.url));

const version = () => JSON.parse(readFileSync(inPackage("package.json"), "utf8")).version;

/** A path as a shell takes it: quoted when it holds a space. */
const quoted = (text) => (/\s/.test(text) ? JSON.stringify(text) : text);

/** Each target's writer, and the file it writes when none is named. */
const TARGETS = {
  "roles-css": { emit: () => emitRolesCss(), file: inPackage("src/styles/roles.css") },
  json: { emit: (theme) => emitTokensJson(theme, version()), file: inPackage("src/lib/tokens.json") },
  "fonts-css": { emit: () => emitFontFaces("/fonts/"), file: inPackage("src/styles/fonts.css") },
  "fonts-bundle-css": { emit: () => emitFontFaces("./fonts/"), file: inPackage("src/styles/fonts-bundle.css") },
  icons: { emit: () => emitIcons(phosphorDir()), file: inPackage("src/lib/icons/phosphor.json") },
  "icons-own": { emit: () => emitOwnIcons(), file: inPackage("src/lib/icons/bruhs.json") },
  "icons-module": { emit: () => emitIconsModule(loadTables()), file: inPackage("src/lib/icons/index.ts") },
  swift: { emit: (theme) => emitSwift(theme) },
  "palette-ts": { emit: (theme) => emitPaletteTs(theme) },
  "react-native": { emit: (theme) => emitReactNative(theme) },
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
      "  fonts-css [file]   every @font-face rule, loading from /fonts/ (default: src/styles/fonts.css in the package)",
      "  fonts-bundle-css [file]  the same, loading from ./fonts/ (default: src/styles/fonts-bundle.css in the package)",
      "  icons [file]       every Phosphor icon's drawing (default: src/lib/icons/phosphor.json in the package), in a checkout only",
      "  icons-module [file]  the core icons as a module, for a canvas (default: src/lib/icons/index.ts in the package)",
      "  swift <file>       colours, roles, radii and motion for native Mac apps",
      "  palette-ts <file>  the palette as sRGB hex in a TypeScript module, for React Native",
      "  react-native <file>  the palette, the roles in each appearance, radii, motion and fonts, for React Native",
    ].join("\n"),
  );
  process.exit(2);
}

const theme = readTheme();
assertRolesExist(theme);
const shown = path.relative(process.cwd(), path.resolve(file)) || file;
// The hint runs from the folder this command was run in, so it names this script and the file from there.
const regenerate = `node ${quoted(path.relative(process.cwd(), fileURLToPath(import.meta.url)))} ${target}${named ? ` ${quoted(named)}` : ""}`;
writeOrCheck(file, spec.emit(theme), check, regenerate);
console.log(check ? `bruhs-theme-tokens: ${shown} matches the tokens` : `bruhs-theme-tokens: wrote ${shown}`);

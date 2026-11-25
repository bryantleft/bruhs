#!/usr/bin/env node
/**
 * bruhs-theme-swift — writes the bruhs tokens as a Swift file for native Mac apps: every colour
 * in Display P3, the semantic roles (src/lib/semantic.ts) as appearance-aware colours, and
 * the radius and motion tokens.
 *
 *   bruhs-theme-swift <output.swift>          write the file
 *   bruhs-theme-swift <output.swift> --check  fail if the file differs from the tokens
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import { semanticColors } from "../src/lib/semantic.ts";
import { emitSwift } from "./lib/emit-swift.ts";
import { assertRolesExist } from "./lib/roles.ts";
import { readTheme } from "./lib/theme.ts";
import { writeOrCheck } from "./lib/write.ts";

const [output, flag, ...extra] = process.argv.slice(2);
// A flag where the file belongs is a mistake, never the file's name.
if (!output || output.startsWith("-") || (flag && flag !== "--check") || extra.length) {
  console.error("usage: bruhs-theme-swift <output.swift> [--check]");
  process.exit(2);
}

const theme = readTheme();
assertRolesExist(theme);
const check = flag === "--check";
// The hint runs from the folder this command was run in, so it names this script and the file from there.
const quoted = (text) => (/\s/.test(text) ? JSON.stringify(text) : text);
writeOrCheck(output, emitSwift(theme), check, `node ${quoted(path.relative(process.cwd(), fileURLToPath(import.meta.url)))} ${quoted(output)}`);
console.log(
  check
    ? `bruhs-theme-swift: ${output} matches the tokens`
    : `bruhs-theme-swift: wrote ${theme.colors.size} colours and ${Object.keys(semanticColors).length} roles to ${output}`,
);

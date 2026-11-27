#!/usr/bin/env node
/**
 * bruhs-theme-lint-native — keeps a Mac app's SwiftUI and AppKit content on the Bruhs theme: no system accent or system
 * colors, no large titles in content, type from BruhsType, a skeleton for an unknown wait, and no bullets, middle dots
 * or dashes in interface text. Silence one line with a `bruhs-native-ignore` comment saying why.
 *
 *   bruhs-theme-lint-native <folder> [folder…]
 *
 * An app with rules of its own imports THEME_RULES, SEPARATORS, swiftFiles and lintFile from `scripts/lib/lint-native.mjs`.
 */
import { lintFile, SEPARATORS, swiftFiles, THEME_RULES } from "./lib/lint-native.mjs";

const folders = process.argv.slice(2);
if (!folders.length) {
  console.error("Usage: bruhs-theme-lint-native <folder> [folder…]");
  process.exit(2);
}
const findings = folders.flatMap((folder) => [...swiftFiles(folder)].flatMap((file) => lintFile(file, [...THEME_RULES, SEPARATORS])));
if (findings.length) {
  console.error(`${findings.join("\n")}\n\nbruhs-theme-lint-native: ${findings.length} place(s) break the theme's native rules.`);
  process.exit(1);
}
console.log(`bruhs-theme-lint-native: ${folders.join(", ")} use the Bruhs theme`);

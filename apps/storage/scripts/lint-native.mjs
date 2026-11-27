#!/usr/bin/env node
/**
 * Keeps Pith's SwiftUI content on the bruhs theme. The theme's own native rules (packages/ui, `bruhs-theme-lint-native`)
 * run on Pith's views: no system colours or accent, no in-content large titles, type from BruhsType, a skeleton for an
 * unknown wait, and no bullets, middle dots or dashes in interface text. The disk map's web files follow the separator
 * rule too. Pith adds its own: System Settings opens through one opener, and only DiskModel's own files may set what
 * DiskModel alone sets. Silence one line with a `bruhs-native-ignore` comment saying why.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { filesWith, lintFile, SEPARATORS, swiftFiles, THEME_RULES } from "../../../packages/ui/scripts/lib/lint-native.mjs";

const views = fileURLToPath(new URL("../native/Sources/Pith", import.meta.url));
// PithCore builds text the views show, such as the menu bar's value, so its strings follow the separator rule too.
const core = fileURLToPath(new URL("../native/Sources/PithCore", import.meta.url));
// The disk map is the web page Pith bundles: its own entry and the shared components it renders.
const diskMap = ["../native-web", "../src/components"].map((dir) => fileURLToPath(new URL(dir, import.meta.url)));

const RULES = [
  ...THEME_RULES,
  // The smoke test records the panes it would open, through the one opener, so it never opens System Settings.
  { pattern: /x-apple\.systempreferences|openSystemSettingsLoginItems/, fix: "open System Settings with openSystemSettings(.<pane>), adding the pane to SystemSettingsPane.swift", skip: "SystemSettingsPane.swift", codeOnly: true },
];

/**
 * What DiskModel alone sets, which its split into DiskModel+*.swift can't keep `private(set)`, since Swift's `private`
 * doesn't reach across files: a write from any other file fails here, as the compiler would have failed it.
 */
const DISK_MODEL_SETS = ["changes", "edited", "freesAge", "live", "liveMapsShown", "liveView", "movesUnderWay", "note", "progress", "rescanning",
  "resultJSON", "scope", "selectedFrees", "selectedItems", "selectedPlan", "selection", "trashed"];
/** Every name a DiskModel goes by in Pith's files, from the declarations giving one: `disk: DiskModel`, `let reopened = DiskModel()`. */
const diskModelNames = new Set();
for (const file of swiftFiles(views)) {
  for (const [, typed, made] of readFileSync(file, "utf8").matchAll(/\b(\w+)\s*:\s*DiskModel(?![.\w])|\b(?:let|var)\s+(\w+)\s*=\s*DiskModel\(/g)) {
    diskModelNames.add(typed ?? made);
  }
}
const DISK_MODEL_WRITES = {
  pattern: new RegExp(`\\b(?:${[...diskModelNames].join("|")})\\.(?:${DISK_MODEL_SETS.join("|")})\\s*(?:=(?!=)|\\+=|-=)`),
  fix: "only DiskModel sets this; call the DiskModel method that keeps its bookkeeping, such as setSelection",
  codeOnly: true,
};

const findings = [];
for (const file of swiftFiles(views)) findings.push(...lintFile(file, [...RULES, SEPARATORS, ...(path.basename(file).startsWith("DiskModel") ? [] : [DISK_MODEL_WRITES])]));
for (const file of swiftFiles(core)) findings.push(...lintFile(file, [SEPARATORS]));
// The page's words live in its components and in the plain modules beside them, as the hover card's do.
for (const dir of diskMap) for (const extension of [".tsx", ".ts"]) for (const file of filesWith(dir, extension)) findings.push(...lintFile(file, [SEPARATORS]));

if (findings.length) {
  console.error(`${findings.join("\n")}\n\nlint-native: ${findings.length} place(s) break Pith's native rules.`);
  process.exit(1);
}
console.log("lint-native: Pith's views and disk map use the bruhs theme");

#!/usr/bin/env node
// Copy the Monaspace fonts that @bruhs/theme's @font-face rules load from /fonts/* into
// an app's public directory. Usage: bruhs-theme-fonts [target-dir] (default public/fonts).
// Folders are copied too: fonts/extended holds the files a page fetches only for a character
// the main ones lack. Unchanged files are skipped, so it is cheap to run before every dev
// server and build.

import { copyFileSync, mkdirSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const source = fileURLToPath(new URL("../fonts", import.meta.url));
const target = path.resolve(process.argv[2] ?? "public/fonts");

/** The package's own record of where each file came from. An app has no use for it. */
const NOT_COPIED = new Set(["SOURCES.json"]);

let copied = 0;
function copy(from, to) {
  mkdirSync(to, { recursive: true });
  for (const name of readdirSync(from)) {
    if (NOT_COPIED.has(name)) continue;
    const file = path.join(from, name);
    const destination = path.join(to, name);
    const found = statSync(file);
    if (found.isDirectory()) {
      copy(file, destination);
      continue;
    }
    let current;
    try {
      current = statSync(destination);
    } catch {
      current = undefined;
    }
    if (current?.size === found.size) continue;
    copyFileSync(file, destination);
    copied += 1;
  }
}

copy(source, target);
if (copied > 0) {
  console.log(`bruhs-theme-fonts: copied ${copied} file(s) to ${path.relative(process.cwd(), target) || "."}`);
}

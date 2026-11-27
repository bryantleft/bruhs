#!/usr/bin/env node
/**
 * Writes dist/bruhs.js: the optional script as one file, for a page on the compiled stylesheet to load with
 * <script type="module">. It is src/script/index.mjs without its comments (see script-file.mjs): the module has no
 * imports, so there is nothing to bundle.
 *
 * `--check -` reads a module from standard input and writes nothing: it says whether the build would take it.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { shipped } from "./script-file.mjs";

const checking = process.argv[2] === "--check";
try {
  const file = shipped(readFileSync(checking ? 0 : new URL("../src/script/index.mjs", import.meta.url), "utf8"));
  if (!checking) {
    mkdirSync(new URL("../dist/", import.meta.url), { recursive: true });
    writeFileSync(new URL("../dist/bruhs.js", import.meta.url), file);
  }
} catch (error) {
  console.error(`build-script: ${error.message}. Nothing was written.`);
  process.exit(1);
}

#!/usr/bin/env node
/**
 * Writes dist/bruhs.js: the optional script as one file, for a page on the compiled stylesheet to load with
 * <script type="module">. It is src/script/index.mjs byte for byte: the module has no imports, so there is nothing to
 * bundle, and it is small enough to ship as it is written.
 */
import { copyFileSync, mkdirSync } from "node:fs";

const from = new URL("../src/script/index.mjs", import.meta.url);
const to = new URL("../dist/bruhs.js", import.meta.url);
mkdirSync(new URL("../dist/", import.meta.url), { recursive: true });
copyFileSync(from, to);

// Run with: node --test tests/scripts.test.mjs
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

const DIR = new URL("../src/scripts/", import.meta.url);

test("every script is a module, so two of them can give a function the same name", () => {
  // A file with no import and no export is a global script to TypeScript, and a second `bind` anywhere is an error
  // that only the slow type check reports.
  for (const name of readdirSync(DIR).filter((file) => file.endsWith(".ts"))) {
    const source = readFileSync(new URL(name, DIR), "utf8");
    assert.match(source, /^(?:import|export)\b/m, `src/scripts/${name} has no import and no export`);
  }
});

import assert from "node:assert/strict";
import { test } from "node:test";
import { emitPaletteTs } from "../scripts/lib/emit-palette-ts.ts";
import { readTheme } from "../scripts/lib/theme.ts";

test("emitPaletteTs writes the file Outside already has", () => {
  const lines = emitPaletteTs(readTheme()).split("\n");
  assert.deepEqual(lines.slice(0, 5), [
    "// Generated from packages/ui/src/styles/index.css by pnpm sync:brand.",
    "export const palette = {",
    "  'bruh-eye': '#0a0a0a',",
    "  'bruh-mouth': '#ec6055',",
    "  'bruh-base': '#fada5e',",
  ]);
  assert.deepEqual(lines.slice(-2), ["} as const;", ""]);
  assert.equal(lines.length, 106);
});

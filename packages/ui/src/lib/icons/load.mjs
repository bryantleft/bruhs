/**
 * Reads the icon tables from beside this file. Node only: the plugin, the linter and the writers use it. A page takes
 * the pure functions from table.mjs and fetches the drawings it needs, so this file never belongs in a bundle.
 */
import { readFileSync } from "node:fs";

/**
 * Phosphor's table, Bruhs' own drawings and the core list.
 * @returns {import("./table.mjs").Tables}
 */
export function loadTables() {
  const read = (name) => JSON.parse(readFileSync(new URL(name, import.meta.url), "utf8"));
  return { phosphor: read("./phosphor.json"), bruhs: read("./bruhs.json"), core: read("./core.json") };
}

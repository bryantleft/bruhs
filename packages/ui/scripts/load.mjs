/**
 * Loads one of the package's TypeScript modules for a command.
 *
 * A checkout runs the sources as they are. An installed copy sits under node_modules, where Node refuses to strip
 * types, so it runs the copy `pnpm build` compiled into dist/tokens. A checkout never runs that copy: there it may be
 * older than the sources.
 */
import path from "node:path";
import { fileURLToPath } from "node:url";

const installed = fileURLToPath(import.meta.url).split(path.sep).includes("node_modules");

/** @param {string} module A path from the package's root, without its extension: `scripts/lib/theme`. */
export async function load(module) {
  if (!installed) return import(new URL(`../${module}.ts`, import.meta.url).href);
  const compiled = new URL(`../dist/tokens/${module}.js`, import.meta.url).href;
  try {
    return await import(compiled);
  } catch (error) {
    // Only when the compiled module itself is missing: anything it failed to load is a fault of its own.
    if (error?.code !== "ERR_MODULE_NOT_FOUND" || error.url !== compiled) throw error;
    throw new Error("This copy of @bruhs/theme has no compiled token writers in dist/tokens. Reinstall it, or run `pnpm build` in the package.");
  }
}

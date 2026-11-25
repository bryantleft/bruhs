/**
 * Loads one of the package's TypeScript modules for a command.
 *
 * Node runs the sources as they are from a checkout. Under node_modules it refuses to strip types, and older Nodes
 * can't at all, so there the command runs the copy `pnpm build` compiled into dist/tokens.
 */
const REFUSED = new Set(["ERR_UNSUPPORTED_NODE_MODULES_TYPE_STRIPPING", "ERR_UNKNOWN_FILE_EXTENSION"]);

/** @param {string} module A path from the package's root, without its extension: `scripts/lib/theme`. */
export async function load(module) {
  try {
    return await import(new URL(`../${module}.ts`, import.meta.url).href);
  } catch (error) {
    if (!REFUSED.has(error?.code)) throw error;
  }
  try {
    return await import(new URL(`../dist/tokens/${module}.js`, import.meta.url).href);
  } catch (error) {
    if (error?.code !== "ERR_MODULE_NOT_FOUND") throw error;
    throw new Error("This copy of @bruhs/theme has no compiled token writers in dist/tokens. Reinstall it, or run `pnpm build` in the package.");
  }
}

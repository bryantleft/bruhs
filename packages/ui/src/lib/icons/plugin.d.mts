import type { Tables } from "./table.mjs";

/** What the plugin asks of Tailwind. */
interface PluginApi {
  matchUtilities(utilities: Record<string, (value: string, extra: { modifier: string | null }) => Record<string, unknown>>, options: { values: Record<string, string>; modifiers: Record<string, string> }): void;
}

/** The plugin for a set of tables: for a test, or an app with drawings of its own. */
export function iconPlugin(tables: Pick<Tables, "phosphor" | "bruhs">): (api: PluginApi) => void;

/** The plugin on the package's own tables, which the theme's stylesheet loads. */
declare const plugin: (api: PluginApi) => void;
export default plugin;

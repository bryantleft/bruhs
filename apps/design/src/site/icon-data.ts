/**
 * The theme's icon tables, read once at build time. The table of drawings is 1.8 MB, so only the Icons page and the
 * two files it serves import this, and nothing a page's script imports does.
 */
import bruhs from "@bruhs/theme/icons/bruhs.json";
import core from "@bruhs/theme/icons/core.json";
import phosphor from "@bruhs/theme/icons/phosphor.json";
import phosphorText from "@bruhs/theme/icons/phosphor.json?raw";
import type { IconTable } from "./icons.ts";

/** Every Phosphor icon's bold, regular and fill cuts. */
export const table = phosphor as unknown as IconTable;
/** The same, as the file the theme ships, byte for byte. */
export const tableText: string = phosphorText;
/** Bruhs' own drawings, which win over Phosphor's at the sizes they have. */
export const own = bruhs as Readonly<Record<string, Readonly<Record<string, readonly string[]>>>>;
/** The core icons, each with its SF Symbol. */
export const symbols: Readonly<Record<string, string>> = core;

/** The types of load.mjs, which is plain JavaScript so that every tool reads it as it is. */
import type { Tables } from "./table.mjs";

/** The three tables, read from beside the module. Node only. */
export function loadTables(): Tables;

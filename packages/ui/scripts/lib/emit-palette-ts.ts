/**
 * The palette as sRGB hex in a TypeScript module, for React Native views that can't read CSS. Outside is its user.
 * Channels are clipped rather than fitted, as the script this replaced did, so the game's colours stay where they are.
 */
import { toClippedHex } from "../../src/lib/oklch.ts";
import type { Theme } from "./theme.ts";

export function emitPaletteTs(theme: Theme): string {
  const entries = [...theme.colors].map(([name, { oklch }]) => `  '${name}': '${toClippedHex(oklch)}',`);
  return `// Generated from packages/ui/src/styles/index.css by pnpm sync:brand.\nexport const palette = {\n${entries.join("\n")}\n} as const;\n`;
}

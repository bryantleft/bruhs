/**
 * The site's data, read once at build time. This is the only module in `src/site` with imports that Vite resolves
 * and Node can't, so everything else stays testable with `node --test`.
 */
import agents from "@bruhs/theme/AGENTS.md?raw";
import changelogText from "@bruhs/theme/CHANGELOG.md?raw";
import coreIcons from "@bruhs/theme/icons/core.json";
import base from "@bruhs/theme/styles/base.css?raw";
import components from "@bruhs/theme/styles/components.css?raw";
import roles from "@bruhs/theme/styles/roles.css?raw";
import tokens from "@bruhs/theme/tokens.json";
import { classesIn, utilitiesIn } from "./classes.ts";
import { FACE_ICONS, FRUIT_ICONS } from "./icons.ts";
import { cutGuide, outlineOf } from "./guide.ts";
import { type PageEntry, pages, type SectionEntry } from "./pages.ts";
import { buildIndex } from "./search-index.ts";
import { allTokens, type TokenFile } from "./tokens.ts";

export const guide = cutGuide(agents);
export const tokenFile = tokens as unknown as TokenFile;
export const componentsCss: string = components;
export const changelog: string = changelogText;

/**
 * What each role is for, from the guide's own table of roles, keyed by utility. A row that names two roles gives
 * both the same words.
 */
export const roleUses: Readonly<Record<string, string>> = (() => {
  const block = guide.blocks.find((entry) => entry.address === "color-vocabulary/roles");
  if (!block) throw new Error("The guide has no roles section to read each role's use from.");
  const uses: Record<string, string> = {};
  for (const line of block.markdown.split("\n")) {
    const cells = line.split("|").map((cell) => cell.trim());
    if (cells.length < 6 || !cells[1].startsWith("`")) continue;
    for (const [, name] of cells[1].matchAll(/`([a-z-]+)`/g)) uses[name] = cells[4];
  }
  return uses;
})();

/** A page's sections, in order. */
export const outline = (page: PageEntry): SectionEntry[] => outlineOf(page, guide.blocks, changelog);

/** The core icons, each with its SF Symbol, in the list's order. */
export const coreSymbols: Readonly<Record<string, string>> = coreIcons;

export const searchIndex = buildIndex({
  pages,
  blocks: guide.blocks,
  changelog,
  tokens: allTokens(tokenFile),
  classes: classesIn(componentsCss),
  utilities: utilitiesIn(base + roles),
  icons: [...Object.entries(coreSymbols).map(([name, symbol]) => ({ name, symbol })), ...[...FACE_ICONS, ...FRUIT_ICONS].map((name) => ({ name }))],
});

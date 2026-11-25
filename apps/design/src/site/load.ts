/**
 * The site's data, read once at build time. This is the only module in `src/site` with imports that Vite resolves
 * and Node can't, so everything else stays testable with `node --test`.
 */
import agents from "@bruhs/theme/AGENTS.md?raw";
import changelogText from "@bruhs/theme/CHANGELOG.md?raw";
import components from "@bruhs/theme/styles/components.css?raw";
import tokens from "@bruhs/theme/tokens.json";
import { classesIn } from "./classes.ts";
import { cutGuide, outlineOf } from "./guide.ts";
import { type PageEntry, pages, type SectionEntry } from "./pages.ts";
import { buildIndex } from "./search-index.ts";
import { allTokens, type TokenFile } from "./tokens.ts";

export const guide = cutGuide(agents);
export const tokenFile = tokens as unknown as TokenFile;
export const componentsCss: string = components;
export const changelog: string = changelogText;

/** A page's sections, in order. */
export const outline = (page: PageEntry): SectionEntry[] => outlineOf(page, guide.blocks, changelog);

export const searchIndex = buildIndex({ pages, blocks: guide.blocks, changelog, tokens: allTokens(tokenFile), classes: classesIn(componentsCss) });

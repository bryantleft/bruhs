/**
 * The guide (`packages/ui/AGENTS.md`) cut into blocks, so a page can say which parts of it it covers. A block is a
 * `##` section's own text, or one `###` section. Pure: the caller hands in the Markdown.
 */
import type { PageEntry, SectionEntry } from "./pages.ts";

export interface GuideBlock {
  /** `motion` for a `##` section's own text, `motion/rules` for a `###` inside it. */
  readonly address: string;
  /** The heading without its number: `Buttons`. */
  readonly title: string;
  /** The heading as the guide writes it: `10.1 Buttons`. */
  readonly heading: string;
  readonly depth: 2 | 3;
  /** The block's text without its heading, trimmed. */
  readonly markdown: string;
}

export interface Guide {
  /** Everything before the first `##`. */
  readonly opening: string;
  readonly blocks: readonly GuideBlock[];
}

const NUMBER = /^\d+(?:\.\d+)*\.?\s+/;

/** An id from a heading: `10.1 Buttons` is `buttons`, `Canvas / panel / card tones` is `canvas-panel-card-tones`. */
export function slug(text: string): string {
  return text.toLowerCase().replace(NUMBER, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function cutGuide(markdown: string): Guide {
  const opening: string[] = [];
  const drafts: { address: string; title: string; heading: string; depth: 2 | 3; lines: string[] }[] = [];
  let section = "";
  let fenced = false;
  for (const line of markdown.split("\n")) {
    if (line.startsWith("```")) fenced = !fenced;
    const heading = fenced ? null : line.match(/^(#{2,3}) (.+)$/);
    if (heading) {
      const text = heading[2].trim();
      const depth = heading[1].length as 2 | 3;
      if (depth === 2) section = slug(text);
      drafts.push({ address: depth === 2 ? section : `${section}/${slug(text)}`, title: text.replace(NUMBER, ""), heading: text, depth, lines: [] });
    } else if (!fenced && line.trim() === "---") {
      // A rule between sections belongs to neither.
    } else (drafts.length ? drafts[drafts.length - 1].lines : opening).push(line);
  }
  return {
    opening: opening.join("\n").trim(),
    blocks: drafts.map(({ lines, ...block }) => ({ ...block, markdown: lines.join("\n").trim() })),
  };
}

/** The blocks at the given addresses, in the guide's order. `motion/*` is a section's own text and every part of it. */
export function expand(addresses: readonly string[], blocks: readonly GuideBlock[]): GuideBlock[] {
  const wanted = new Set<string>();
  for (const address of addresses) {
    const whole = address.endsWith("/*") ? address.slice(0, -2) : null;
    const found = blocks.filter((block) => (whole ? block.address === whole || block.address.startsWith(`${whole}/`) : block.address === address));
    if (!found.length) throw new Error(`The guide has no block at ${address}.`);
    for (const block of found) wanted.add(block.address);
  }
  return blocks.filter((block) => wanted.has(block.address));
}

const last = (address: string): string => address.slice(address.lastIndexOf("/") + 1);
const entry = (block: GuideBlock): { id: string; title: string } => ({ id: last(block.address), title: block.title });

export interface Release {
  readonly version: string;
  /** What follows the version in its heading, such as a date, without its brackets. */
  readonly date: string;
  readonly markdown: string;
}

/** The changelog cut at each `## x.y.z` heading, newest first as it is written. */
export function cutChangelog(changelog: string): Release[] {
  const releases: { version: string; date: string; lines: string[] }[] = [];
  for (const line of changelog.split("\n")) {
    const heading = line.match(/^## (\d+\.\d+\.\d+)\b\s*(.*)$/);
    if (heading) releases.push({ version: heading[1], date: heading[2].replace(/^\(|\)$/g, ""), lines: [] });
    else if (releases.length) releases[releases.length - 1].lines.push(line);
  }
  return releases.map(({ lines, ...release }) => ({ ...release, markdown: lines.join("\n").trim() }));
}

/** The changelog's versions as sections: `## 0.5.0 (2026-11-24)` is the section `0.5.0`. */
export function versionsOf(changelog: string): SectionEntry[] {
  return cutChangelog(changelog).map(({ version }) => ({ id: version, title: version }));
}

/**
 * A page's sections in order. A hand-built page has its own, then the blocks it renders from the guide. A guide page
 * has the guide's headings, and one that covers a single section lists that section's parts, since the section's own
 * heading would repeat the page's title.
 */
export function outlineOf(page: PageEntry, blocks: readonly GuideBlock[], changelog = ""): SectionEntry[] {
  if (page.path === "/changelog") return versionsOf(changelog);
  if (page.kind !== "guide") return [...(page.sections ?? []), ...expand(page.renders ?? [], blocks).map(entry)];
  const covered = expand(page.guide, blocks);
  const sections = covered.filter((block) => block.depth === 2);
  const partsOf = (section: GuideBlock) => covered.filter((block) => block.depth === 3 && block.address.startsWith(`${section.address}/`));
  if (sections.length === 1 && covered.every((block) => block === sections[0] || block.address.startsWith(`${sections[0].address}/`))) return partsOf(sections[0]).map(entry);
  const nested = new Set(sections.flatMap((section) => partsOf(section).map((part) => part.address)));
  return covered
    .filter((block) => !nested.has(block.address))
    .map((block) => {
      const children = block.depth === 2 ? partsOf(block).map(entry) : [];
      return children.length ? { ...entry(block), children } : entry(block);
    });
}

/** A page as plain text for an agent: its name, its line, then the guide's own words for every block it covers. */
export function markdownOf(page: PageEntry, guide: Guide, extra = ""): string {
  const parts = [`# ${page.name}`, `${page.line}.`];
  for (const block of expand(page.guide, guide.blocks)) {
    parts.push(`${"#".repeat(block.depth)} ${block.heading}${block.markdown ? `\n\n${block.markdown}` : ""}`);
  }
  if (extra.trim()) parts.push(extra.trim());
  return `${parts.join("\n\n")}\n`;
}

/**
 * Every page of the site, in order. The sidebar, the contents, section headings, search, titles, descriptions, cards
 * and each page's plain text all read this list, so a name or a line is written once. Pure data.
 */
import { slug } from "./guide.ts";

export type Kind = "home" | "specimen" | "component" | "guide" | "plain";
export type Group = "Start" | "Foundations" | "Components" | "Guidelines" | "Brand" | "Header";

export interface SectionEntry {
  readonly id: string;
  readonly title: string;
  readonly children?: readonly { readonly id: string; readonly title: string }[];
}

export interface PageEntry {
  /** `/colors`, and `/` for Overview. */
  readonly path: string;
  readonly name: string;
  readonly group: Group;
  readonly kind: Kind;
  /** One short line with no full stop: the tile, the description, the search hint and the card. */
  readonly line: string;
  /** The guide blocks this page covers, as addresses. `motion/*` is a section and all its parts. */
  readonly guide: readonly string[];
  /** The covered blocks a hand-built page renders from the guide, after its own sections. A guide page renders all. */
  readonly renders?: readonly string[];
  /** Sections written by hand, in order. */
  readonly sections?: readonly SectionEntry[];
}

/** The sidebar's groups, in order. The header's two pages have no group there. */
export const GROUPS: readonly Group[] = ["Start", "Foundations", "Components", "Guidelines", "Brand"];

const section = (title: string, children: readonly string[] = []): SectionEntry =>
  children.length ? { id: slug(title), title, children: children.map((child) => ({ id: slug(child), title: child })) } : { id: slug(title), title };
const sections = (...titles: string[]): SectionEntry[] => titles.map((title) => section(title));
const parts = (...names: string[]): string[] => names.map((name) => `component-patterns/${name}`);

export const pages: readonly PageEntry[] = [
  // Start
  { path: "/", name: "Overview", group: "Start", kind: "home", line: "A design system with colors named after fruit and type set in Monaspace", guide: [], sections: sections("Start", "Foundations", "Components", "Guidelines", "Brand") },
  { path: "/start", name: "Get started", group: "Start", kind: "guide", line: "Add Bruhs to a project with Tailwind, a compiled file or your own host", guide: ["adoption/*", "global-document-setup"] },
  { path: "/script", name: "Script", group: "Start", kind: "component", line: "One optional file for tabs, menus, the palette and toasts", guide: ["the-script/*"], sections: sections("What it does", "How to load it", "The keys", "Without it") },
  { path: "/principles", name: "Principles", group: "Start", kind: "guide", line: "The ideas and the rules every Bruhs interface keeps", guide: ["core-philosophy", "required-design-rules", "when-in-doubt"] },

  // Foundations
  {
    path: "/colors",
    name: "Colors",
    group: "Foundations",
    kind: "specimen",
    line: "Seven accents and two warm neutrals in OKLCH",
    guide: ["color-vocabulary", "color-vocabulary/utilities", "color-vocabulary/canvas-panel-card-tones", "opacity-conventions"],
    renders: ["color-vocabulary/utilities", "color-vocabulary/canvas-panel-card-tones", "opacity-conventions"],
    sections: [section("Accents", ["Lychee", "Persimmon", "Durian", "Pandan", "Blueberry", "Mangosteen", "Dragonfruit"]), section("Neutrals", ["Rambutan", "Longan"])],
  },
  { path: "/roles", name: "Roles", group: "Foundations", kind: "specimen", line: "What each color is for, in dark and in light", guide: ["color-vocabulary/roles", "color-vocabulary/tones"], sections: sections("Surfaces", "Text", "Lines and fills", "Accents", "Danger", "Status", "Tones", "Scroll bars") },
  { path: "/appearance", name: "Appearance", group: "Foundations", kind: "specimen", line: "Dark, light and increased contrast", guide: ["color-vocabulary/appearance", "color-vocabulary/paper", "color-vocabulary/forced-colors"], sections: sections("Every component", "Choosing an appearance", "Paper and forced colors") },
  { path: "/typography", name: "Typography", group: "Foundations", kind: "specimen", line: "A Monaspace family for each text role", guide: ["typography/*"], renders: ["typography/rules"], sections: sections("Families", "Scale", "Characters", "Italics", "Joined symbols", "Long text", "Before the font loads") },
  { path: "/icons", name: "Icons", group: "Foundations", kind: "specimen", line: "Bruhs' own icons, and all of Phosphor", guide: ["icons/*"], sections: sections("Writing one", "Core", "Faces and fruits", "All of Phosphor", "Rules") },
  { path: "/radius", name: "Radius", group: "Foundations", kind: "specimen", line: "Six corner sizes named after fruit", guide: ["radius-vocabulary/*"], sections: sections("Scale", "Concentric nesting", "Rules") },
  { path: "/spacing", name: "Spacing", group: "Foundations", kind: "specimen", line: "Spacing for each layout", guide: ["spacing/*"], sections: sections("Common values", "Rules") },
  { path: "/elevation", name: "Elevation", group: "Foundations", kind: "specimen", line: "Depth through background tones and inset rings", guide: ["elevation", "elevation/bloom"], sections: sections("Surface levels", "Bloom", "Rules") },
  { path: "/surfaces", name: "Surfaces", group: "Foundations", kind: "specimen", line: "Separate content with space or surfaces", guide: parts("surfaces", "divided-grid"), sections: sections("Hierarchy", "Divided grid", "Rules") },
  { path: "/motion", name: "Motion", group: "Foundations", kind: "specimen", line: "Durations, easing curves, and four ways to enter and leave", guide: ["motion/*"], sections: sections("Durations", "Easings", "Enter and leave", "Rules") },

  // Components
  { path: "/buttons", name: "Buttons", group: "Components", kind: "component", line: "Styles for primary and secondary actions", guide: ["component-patterns", ...parts("buttons")], sections: sections("Tones", "Sizes and states", "With icons", "Rules") },
  { path: "/forms", name: "Forms", group: "Components", kind: "component", line: "Native controls for text and choices", guide: parts("field", "text-input-and-textarea", "select", "checkbox", "radio", "toggle", "segmented-control"), sections: sections("Field", "Text input", "Select", "Checkbox", "Radio", "Toggle", "Segmented control", "Rules") },
  { path: "/badges", name: "Badges", group: "Components", kind: "component", line: "Status labels in soft and outline styles, in any tone", guide: parts("badge"), sections: sections("Soft", "Outline", "With icons") },
  { path: "/navigation", name: "Navigation", group: "Components", kind: "component", line: "Links, tabs, breadcrumbs and disclosures", guide: parts("link", "tabs", "breadcrumb", "disclosure"), sections: sections("Link", "Tabs", "Breadcrumb", "Disclosure") },
  { path: "/tables", name: "Tables", group: "Components", kind: "component", line: "Rows of data, sorted and chosen", guide: parts("table"), sections: sections("Table", "Sorting", "Choosing rows") },
  { path: "/overlays", name: "Overlays", group: "Components", kind: "component", line: "Floating content and stacking order", guide: [...parts("dialog", "sheet", "menu-listbox-and-command-palette", "tooltip", "command-palette"), "elevation/stacking-layers"], sections: sections("Dialog", "Sheet", "Menu", "Tooltip", "Command palette", "Layers") },
  { path: "/feedback", name: "Feedback", group: "Components", kind: "component", line: "Alerts, toasts, progress, skeletons, spinners and empty states", guide: parts("alert", "toast", "progress-and-meter", "skeleton", "spinner", "empty-error-and-404-states"), sections: sections("Alert", "Toast", "Progress and meter", "Skeleton", "Spinner", "Empty state", "Rules") },
  { path: "/code", name: "Code", group: "Components", kind: "component", line: "Code blocks, inline code and keys", guide: parts("code-and-keys"), sections: sections("Code block", "Inline code", "Keys") },

  // Guidelines
  { path: "/accessibility", name: "Accessibility", group: "Guidelines", kind: "guide", line: "Contrast, focus and what every control must say", guide: ["accessibility", "focus-and-states"] },
  { path: "/responsive", name: "Responsive", group: "Guidelines", kind: "guide", line: "Breakpoints and what changes at each one", guide: ["responsive-breakpoints/*"] },
  { path: "/writing", name: "Writing", group: "Guidelines", kind: "guide", line: "How Bruhs words its interface", guide: ["writing"] },
  { path: "/mac", name: "Native apps", group: "Guidelines", kind: "guide", line: "A Swift package for Mac apps, and tokens for React Native", guide: ["native-apps/*"] },

  // Brand
  {
    path: "/bruhs",
    name: "Logo",
    group: "Brand",
    kind: "specimen",
    line: "Three expressions, eight palettes, and the files every app needs",
    guide: ["brand-assets/*"],
    renders: ["brand-assets/pieces", "brand-assets/files-for-an-app", "brand-assets/rules"],
    sections: sections("Expressions and palettes", "Sizes"),
  },
  { path: "/dither", name: "Dither", group: "Brand", kind: "specimen", line: "The dot Bruh, a level meter and a dotted rule", guide: ["dither/*"], renders: ["dither/page-transitions", "dither/rules"], sections: sections("Bruh", "Level meter", "Rule") },

  // The header's links
  { path: "/agents", name: "Agents", group: "Header", kind: "plain", line: "Copy the setup guide for your coding agent", guide: [] },
  { path: "/changelog", name: "Changelog", group: "Header", kind: "plain", line: "What changed in each release", guide: [] },
];

const clean = (path: string): string => (path.length > 1 ? path.replace(/\/+$/, "") : path) || "/";

/**
 * The page a missing address lands on. It is in no list: no sidebar, search, card or plain text has it, and the host
 * serves it for every address the site doesn't have.
 */
export const notFound: PageEntry = { path: "/404", name: "Page not found", group: "Header", kind: "plain", line: "No page of the Bruhs design system lives at this address", guide: [] };

/** The page at an address. A trailing slash is ignored. */
/** Where a page's plain text lives: its address plus `.md`, and `/index.md` for the first page. */
export function plainTextOf(page: PageEntry): string {
  return page.path === "/" ? "/index.md" : `${page.path}.md`;
}

export function pageAt(path: string): PageEntry {
  if (clean(path) === notFound.path) return notFound;
  const found = pages.find((page) => page.path === clean(path));
  if (!found) throw new Error(`The page list has no page at ${path}.`);
  return found;
}

/** The pages before and after one in the sidebar. The header's pages have neither. */
export function neighbours(path: string): { readonly previous?: PageEntry; readonly next?: PageEntry } {
  const ordered = pages.filter((page) => page.group !== "Header");
  const index = ordered.findIndex((page) => page.path === clean(path));
  if (index < 0) return {};
  return { ...(index > 0 ? { previous: ordered[index - 1] } : {}), ...(index < ordered.length - 1 ? { next: ordered[index + 1] } : {}) };
}

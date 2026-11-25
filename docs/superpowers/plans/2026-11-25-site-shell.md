# The Site's New Shell Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild `apps/design` around one shell with search, copy formats, keys, a theme switch and a phone dock, with every current page moved into it and onto role utilities.

**Architecture:** One page list (`src/site/pages.ts`) drives the sidebar, contents, heading links, search, titles, cards and plain text. Everything that can be decided without a browser lives in pure TypeScript modules under `src/site/`, tested with `node --test`, and thin client scripts under `src/scripts/` wire them to the page. Pages stay static Astro; values come from `@bruhs/theme/tokens.json` and prose for guide pages from `AGENTS.md`.

**Tech Stack:** Astro 7, Tailwind CSS 4, `@bruhs/theme` (workspace), TypeScript, `marked`, `shiki`, `satori` and `@resvg/resvg-js` (cards only), Node 26 test runner.

**Spec:** [docs/superpowers/specs/2026-11-25-site-shell-design.md](../specs/2026-11-25-site-shell-design.md). Its mockup is `docs/superpowers/specs/2026-11-24-bruhs-complete-system/site-merged.html`; open it in a browser when a task says "as drawn".

## Global Constraints

- **Rules of the system.** No size outside the type roles (`text-display-lg` is the largest). No raw longan, rambutan or white except where the palette is the subject, each marked `bruhs-theme-ignore` with a reason. No shadows. Fruit radii only. `bruhs-theme-lint src --light` must stay clean from Task 17 on.
- **Breakpoints.** Tailwind's defaults only. Sidebar and key bar from `lg`. Contents column from `xl`. Dock below `lg`. Bands fold below `sm`. The shell is capped at `96rem`.
- **Widths.** Sidebar 232px (`w-58`). Contents 224px (`w-56`). Key bar 36px (`h-9`). Header 52px (`h-13`). Band 104px (`h-26`).
- **Touch.** Every target at least 44px on a coarse pointer.
- **Browser floor.** Safari 16.4, Chrome 111, Firefox 128. Newer CSS and the `popover` attribute may only add polish and must fail soft.
- **Script.** First paint needs none. Sidebar, contents, heading links, previous and next, and demos work with script off. A page that is not a tool ships at most 30KB of script compressed, router included, and no framework. React only on `/bruhs`.
- **Copy in the interface.** `packages/ui/AGENTS.md` section 17: sentence case, short full sentences, no bullets or dash punctuation, each button names its action. American spelling ("color") in the interface and the guide. British spelling stays in `docs/`.
- **Addresses.** No current address changes.
- **Pith.** `apps/storage/native/Sources/Pith/Theme/BruhsTokens.swift` must stay byte for byte the same.
- **Git.** Work on `main`. Stage by explicit path, never `git add -A`. Never touch `apps/storage/native/README.md`, `apps/storage/scanner/**`, `apps/storage/tests/mcp-client.integration.ts`. Never `git stash`, `git checkout -- <path>` or `git reset`. Do not push. Commit messages are Conventional Commits and end with `Assisted-by: Claude:claude-fable-5-2`.
- **Tools.** `pnpm` is on `PATH` after `export PATH="$S/bin:$PATH"`, where `$S` is the session scratchpad. Check the frontmost app before any GUI work and hold heavy builds while a game is in front.

## Review Focus

- **Script blocked or failing.** The page still reads, navigates and shows its theme as dark. Nothing waits hidden for a script. Checked in Task 18's pass.
- **Bad or unreadable stored choices.** `localStorage` holds `"purple"` as the theme or an old format name, or throws in a private window. Defaults apply and nothing throws. Tests in Tasks 5 and 8.
- **A refused clipboard.** The copy says it failed and how to go on, and the value stays on screen to select. Test in Task 10.
- **Odd search input.** Empty, spaces only, `[`, `(`, `\`, 500 characters. No throw, and an empty result says so. Tests in Task 6.
- **A second page reached without a reload.** After a client-side navigation the filter, keys, search, copy and theme still work. Checked in Task 18's pass, and every script in `src/scripts/` binds on `astro:page-load` or on `document`.

---

## File Structure

```
packages/ui/
  scripts/lint.mjs                    + the neutral rule and --light
  scripts/lib/theme.ts                + type roles, families, layers
  scripts/lib/roles.ts                + propertyOf()
  scripts/lib/emit-tokens-json.ts     + type, font, layer, role.property
  src/lib/tokens.json                 regenerated
  package.json                        0.6.0, exports ./CHANGELOG.md
  AGENTS.md, CHANGELOG.md, README.md
  tests/lint.test.ts                  new
apps/design/
  src/site/pages.ts                   the page list
  src/site/guide.ts                   cuts AGENTS.md into blocks
  src/site/tokens.ts                  rows from the token file
  src/site/formats.ts                 copy formats
  src/site/match.ts                   scoring for search and filter
  src/site/search-index.ts            records, and search over them
  src/site/classes.ts                 component classes and their pages
  src/site/appearance.ts              theme and contrast steps, stored choices
  src/site/keys.ts                    what a key does, and moving between cells
  src/site/curve.ts                   an easing as an SVG path
  src/site/icons.ts                   Phosphor path data
  src/site/load.ts                    the only module with ?raw and JSON imports
  src/site/highlight.ts               shiki with role colours
  src/site/card.ts                    a page's card as PNG bytes
  src/layouts/Shell.astro
  src/components/shell/{Header,Sidebar,Contents,KeyBar,Dock,PagesSheet,SearchDialog,KeysDialog,ThemeSwitch}.astro
  src/components/{Icon,Page,Section,Demo,Band,TokenRows,Toolbar,Prose,GuideBlocks}.astro
  src/scripts/{appearance,copy,shade,filter,keys,search,contents,dock}.ts
  src/styles/{global,prose,highlight}.css
  src/pages/*.astro                   every page, on the shell
  src/pages/{roles,changelog}.astro   new
  src/pages/[guide].astro             the six guide pages
  src/pages/[page].md.ts, search.json.ts, og/[page].png.ts
  tests/{pages,guide,tokens,formats,match,search-index,appearance,keys,curve,demo,built}.test.mjs
```

Deleted by the end: `src/layouts/BaseLayout.astro`, `src/components/{Sidebar,Example,CopiedOverlay,ColorCard,NeutralColorRow,FontSample,TypographyScale,CopyLLMsButton}.*`, `src/data/{colors,typography,fonts,index}.ts`, `src/utils/theme-tokens.ts`. `CodeViewer.tsx`, `LogoShowcase.tsx`, `BruhsSVG.tsx`, `BruhLogo.astro`, `KitchenSink.astro`, `data/branding.ts` and `utils/logo-code.ts` stay.

**Purity rule.** Every module in `src/site/` except `load.ts`, `highlight.ts` and `card.ts` takes its data as arguments, imports other site modules with a `.ts` extension, and uses only erasable TypeScript, so `node --test` can import it directly. Tests read files with `node:fs`.

---

### Task 1: A lint rule for raw neutrals

**Files:**
- Modify: `packages/ui/scripts/lint.mjs`
- Create: `packages/ui/tests/lint.test.ts`

**Interfaces:**
- Produces: `bruhs-theme-lint [paths…] --light`. With `--light` the rule `neutral` runs. Without it the rule is absent and `--skip neutral` is still accepted.

- [ ] **Step 1: Write the failing tests** in `packages/ui/tests/lint.test.ts`. Each writes fixture files to a temp directory and runs `node scripts/lint.mjs <dir> [flags]` with `spawnSync`.

```ts
test("without --light, raw neutrals pass", …)            // file: <p class="text-rambutan-400 bg-longan-900 inset-ring-white/10">  → status 0
test("with --light, raw neutral utilities fail", …)      // same file → status 1; stderr has 3 findings, each "neutral" and naming a role
test("with --light, raw neutral variables fail in CSS", …) // a.css: color: var(--color-rambutan-100); border-color: color-mix(in oklab, white 10%, transparent) → 2 findings
test("with --light, fruit accents and roles pass", …)    // class="bg-persimmon-500 text-fg-secondary border-hairline bg-pandan-500/15" → status 0
test("with --light, an ignore comment still silences a line", …)
test("--skip neutral is accepted with or without --light", …) // status 0 on the failing file with --light --skip neutral
```

- [ ] **Step 2: Run** `cd packages/ui && node --test tests/lint.test.ts`. Expected: FAIL, "with --light" tests exit 0 or report an unknown flag.

- [ ] **Step 3: Implement.** Add to `RULES` an entry with `id: "neutral"`, `light: true`, a `pattern` for the utility prefixes already listed in the `palette` rule followed by `(longan|rambutan)-<2 or 3 digits>` or `white`, with an optional `/<digits>`, and a `cssPattern` for `var(--color-(longan|rambutan)-…)` and the keyword `white`. Fix text: `this app supports light; use a role such as bg-canvas, text-fg-secondary or border-hairline`. Parse `--light` in `parseArgs`. Filter `rules` to drop `light` rules unless the flag is set. Keep every id in the `known` set.

- [ ] **Step 4: Run** the same command. Expected: PASS, 6 tests. Then `pnpm --filter @bruhs/theme run test`. Expected: all pass.

- [ ] **Step 5: Commit** `feat(theme): flag raw neutrals in apps that support light`.

### Task 2: The token file grows, and the package becomes 0.6.0

**Files:**
- Modify: `packages/ui/scripts/lib/theme.ts`, `scripts/lib/roles.ts`, `scripts/lib/emit-tokens-json.ts`, `package.json`, `src/lib/tokens.json`
- Modify: `packages/ui/tests/theme.test.ts`, `tests/emit-tokens-json.test.ts`, `tests/roles.test.ts`

**Interfaces:**
- Produces, in `tokens.json`:
  - `type`: one entry per `@utility text-*` block, keyed without the prefix (`"display-lg"`, `"body-sm"`), each `{ size, lineHeight, weight, tracking, family }` with `family` a key of `font`.
  - `font`: `{ argon, krypton, neon, radon, xenon }`, each the family name string. `--font-sans` and `--font-mono` are left out.
  - `layer`: `{ raised: 10, sticky: 20, overlay: 40, modal: 50, popover: 60, toast: 70, tooltip: 80 }`.
  - on every public role: `"property": "bg" | "text" | "border"`.
  - `version`: `"0.6.0"`.
- Produces: `propertyOf(name: string): "bg" | "text" | "border"` in `scripts/lib/roles.ts`. `text` for `text`, `textSecondary`, `textTertiary`, `accentSoftText`, `dangerSoftText`, `onAccentFill`, `onDangerFill`, `accent`, `statusNormal`, `statusWarning`, `statusCritical`. `border` for `hairline`. `bg` for the rest.
- Produces: package export `"./CHANGELOG.md": "./CHANGELOG.md"`.

- [ ] **Step 1: Write the failing tests.**

```ts
// theme.test.ts
test("reads every type role with its family", …)   // readTheme().type has 20 keys; type["display-lg"] deepEquals { size: "clamp(2.5rem, 4vw + 1rem, 4.5rem)", lineHeight: "1.1", weight: "300", tracking: "-0.025em", family: "krypton" }; type["eyebrow"].family === "argon"
test("reads the five families and the seven layers", …) // Object.keys(font) deepEquals [argon, krypton, neon, radon, xenon]; layer.tooltip === 80
// roles.test.ts
test("names the property each public role usually colours", …) // propertyOf("canvas")==="bg", ("textSecondary")==="text", ("hairline")==="border", ("statusCritical")==="text"
// emit-tokens-json.test.ts
test("gives every public role a property and no internal role one", …)
test("carries type, font and layer", …)
```

Count the `@utility text-*` blocks in `src/styles/index.css` first and use that number in place of 20 if it differs.

- [ ] **Step 2: Run** `cd packages/ui && node --test tests/theme.test.ts tests/roles.test.ts tests/emit-tokens-json.test.ts`. Expected: FAIL on the new tests.

- [ ] **Step 3: Implement.** Extend `Theme` and `readTheme()` in `theme.ts` to parse the three groups from `index.css`. Add `propertyOf`. Emit the new keys in `emitTokensJson`, with `property` only on public roles. Set `"version": "0.6.0"` and the export in `package.json`.

- [ ] **Step 4: Regenerate and verify.**

Run: `cd packages/ui && node scripts/tokens.mjs json && node scripts/tokens.mjs json --check && node scripts/tokens.mjs swift ../../apps/storage/native/Sources/Pith/Theme/BruhsTokens.swift --check && node scripts/tokens.mjs roles-css --check && pnpm run test`
Expected: every check exits 0 and all tests pass. If the Swift check fails only on a version line, stop and ledger a ruling: the Swift file must not change, so the emitter must not print the version.

Run: `git status --short apps/storage/native/Sources apps/outside` . Expected: no output.

- [ ] **Step 5: Commit** `feat(theme): add type roles, families and layers to the token file`.

### Task 3: The guide on roles, in one spelling

**Files:**
- Modify: `packages/ui/AGENTS.md`, `packages/ui/README.md`
- Create: `packages/ui/tests/guide.test.ts`

**Interfaces:**
- Produces: a guide whose fenced snippets hold no raw neutral, and whose prose spells "color". Later tasks render these snippets as text and serve them as `.md`.

- [ ] **Step 1: Write the failing tests** in `packages/ui/tests/guide.test.ts`.

```ts
test("no snippet in the guide holds a raw neutral", …)
// every line inside ``` fences of AGENTS.md: no /(longan|rambutan)-\d+|\bwhite\//
// except lines in the block that follows a line containing "dark-only" (the recipes of 10.11 to 10.17 until project 4)
test("the guide spells color one way", …)   // AGENTS.md and README.md have no /colour/i
```

- [ ] **Step 2: Run** `node --test tests/guide.test.ts`. Expected: FAIL, 17 snippet lines and 15 spellings.

- [ ] **Step 3: Edit the guide.** Replace each raw neutral in a snippet with its role: `text-rambutan-100|200` to `text-fg`, `text-rambutan-300|400` to `text-fg-secondary`, `text-rambutan-500` to `text-fg-tertiary`, `bg-longan-950` to `bg-canvas`, `bg-longan-900` to `bg-surface`, `bg-longan-800` to `bg-surface-card`, `border-*` and `divide-*` and `inset-ring-*` neutrals to `…-hairline`, `bg-white/5` to `bg-fill`, `bg-white/10` to `bg-fill-hover`. For the recipes in 10.11 to 10.17, whose fruit tints are tuned for dark, leave the markup and add one sentence above each first snippet: "This recipe is dark-only until it becomes a class." Rename "Forced colours" to "Forced colors" and fix every other "colour". Read each changed snippet once for sense.

- [ ] **Step 4: Run** `node --test tests/guide.test.ts && pnpm run test`. Expected: PASS.

- [ ] **Step 5: Commit** `docs(theme): move the guide's snippets onto roles and settle on "color"`.

### Task 4: The page list and the guide's blocks

**Files:**
- Create: `apps/design/src/site/pages.ts`, `apps/design/src/site/guide.ts`
- Create: `apps/design/tests/pages.test.mjs`, `apps/design/tests/guide.test.mjs`

**Interfaces:**
- Produces, from `pages.ts`:

```ts
export type Kind = "home" | "specimen" | "component" | "guide" | "plain";
export type Group = "Start" | "Foundations" | "Components" | "Guidelines" | "Brand" | "Header";
export interface SectionEntry { readonly id: string; readonly title: string; readonly children?: readonly { readonly id: string; readonly title: string }[] }
export interface PageEntry {
  readonly path: string;            // "/colors", "/" for Overview
  readonly name: string;
  readonly group: Group;
  readonly kind: Kind;
  readonly line: string;            // one short line: tile, description, search hint, card
  readonly guide: readonly string[];      // guide blocks this page covers, as addresses
  readonly renders?: readonly string[];   // the ones it renders from the guide; a guide page renders all of them
  readonly sections?: readonly SectionEntry[]; // sections written by hand, in order
}
export const GROUPS: readonly Group[];            // Start, Foundations, Components, Guidelines, Brand
export const pages: readonly PageEntry[];         // in sidebar order, then the Header pages
export function pageAt(path: string): PageEntry;  // a trailing slash is ignored; throws on an unknown path
export function neighbours(path: string): { readonly previous?: PageEntry; readonly next?: PageEntry }; // within the sidebar order
```

- Produces, from `guide.ts`:

```ts
export interface GuideBlock { readonly address: string; readonly title: string; readonly depth: 2 | 3; readonly markdown: string }
export function slug(text: string): string;
export function cutGuide(markdown: string): { readonly opening: string; readonly blocks: readonly GuideBlock[] };
export function expand(addresses: readonly string[], blocks: readonly GuideBlock[]): GuideBlock[];
export function outlineOf(page: PageEntry, blocks: readonly GuideBlock[]): SectionEntry[];
export function markdownOf(page: PageEntry, guide: { opening: string; blocks: readonly GuideBlock[] }, extra?: string): string;
```

  - `slug("3. Color vocabulary")` is `"color-vocabulary"`. `slug("10.1 Buttons")` is `"buttons"`. `slug("Canvas / panel / card tones")` is `"canvas-panel-card-tones"`.
  - A `##` section gives one block for its text before the first `###`, addressed by its slug, and one block per `###`, addressed `"<h2>/<h3>"`. `markdown` leaves out the block's own heading line. The text before `## 1.` is `opening`. `---` rules between sections are dropped.
  - `expand` keeps guide order. `"motion/*"` means the `##` block and all its children. An unknown address throws, naming it.
  - `outlineOf`: the page's own `sections`, then one entry per rendered block with `id` the last part of its address and `title` its heading without a number. For a guide page, `##` blocks are entries and their `###` blocks are `children`.
  - `markdownOf`: `# <name>`, a blank line, the page's line, then each covered block under `##` or `###` with its original heading. `extra` is appended for pages with no blocks.

- The pages, their kinds and their blocks:

| Path | Name | Group | Kind | Covers | Renders |
|---|---|---|---|---|---|
| `/` | Overview | Start | home | | |
| `/start` | Get started | Start | guide | `adoption/*`, `global-document-setup` | all |
| `/principles` | Principles | Start | guide | `core-philosophy`, `required-design-rules`, `when-in-doubt` | all |
| `/colors` | Colors | Foundations | specimen | `color-vocabulary`, `color-vocabulary/utilities`, `color-vocabulary/canvas-panel-card-tones`, `opacity-conventions` | the last three |
| `/roles` | Roles | Foundations | specimen | `color-vocabulary/roles` | |
| `/appearance` | Appearance | Foundations | specimen | `color-vocabulary/appearance`, `…/paper`, `…/forced-colors` | |
| `/typography` | Typography | Foundations | specimen | `typography/*` | `typography/rules` |
| `/icons` | Icons | Foundations | specimen | `icons/*` | |
| `/radius` | Radius | Foundations | specimen | `radius-vocabulary/*` | |
| `/spacing` | Spacing | Foundations | specimen | `spacing/*` | |
| `/elevation` | Elevation | Foundations | specimen | `elevation`, `elevation/bloom` | |
| `/surfaces` | Surfaces | Foundations | specimen | `component-patterns/surfaces`, `component-patterns/divided-grid` | |
| `/motion` | Motion | Foundations | specimen | `motion/*` | |
| `/buttons` | Buttons | Components | component | `component-patterns`, `component-patterns/buttons` | |
| `/forms` | Forms | Components | component | `…/text-input-and-textarea`, `…/segmented-control`, `…/select`, `…/checkbox`, `…/radio`, `…/toggle` | |
| `/badges` | Badges | Components | component | `…/soft-badge`, `…/outline-badge`, `…/badge-with-icon` | |
| `/overlays` | Overlays | Components | component | `…/dialog`, `…/menu-listbox-and-command-palette`, `…/tooltip`, `elevation/stacking-layers` | |
| `/feedback` | Feedback | Components | component | `…/spinner`, `…/empty-error-and-404-states` | |
| `/code` | Code | Components | component | `…/code-and-keys` | |
| `/accessibility` | Accessibility | Guidelines | guide | `accessibility`, `focus-and-states` | all |
| `/responsive` | Responsive | Guidelines | guide | `responsive-breakpoints/*` | all |
| `/writing` | Writing | Guidelines | guide | `writing` | all |
| `/mac` | Native Mac apps | Guidelines | guide | `native-mac-apps/*` | all |
| `/bruhs` | Logo | Brand | specimen | | |
| `/dither` | Dither | Brand | specimen | `dither/*` | `dither/page-transitions`, `dither/rules` |
| `/agents` | Agents | Header | plain | | |
| `/changelog` | Changelog | Header | plain | | |

  Hand-written `sections` are each page's current `<h2>` headings, with ids from `slug`. Colors has `accents` with the seven scale names as children and `neutrals` with two. Demo headings that are not sections ("Move to Trash?", "Pick a folder to see what's using space") are left out. Roles has `surfaces`, `text`, `lines-and-fills`, `accent`, `danger`, `status`, `scroll-bars`. Appearance loses `roles`. Each `line` starts from the page's tile text on today's Overview, or from the first sentence of its lead where it has no tile, and has no full stop.

  If a slug in this table does not match the guide, the guide wins: fix the address, not the heading.

- [ ] **Step 1: Write the failing tests.** They import the `.ts` modules directly and read `../../../packages/ui/AGENTS.md`.

```js
// guide.test.mjs
test("slug drops numbers and punctuation", …)                 // the three examples above
test("cuts the guide into an opening and blocks", …)          // opening starts "# Bruhs design system guide"; blocks include addresses "motion", "motion/durations", "component-patterns/buttons"; no block's markdown starts with "#"; no block holds a line that is only "---"
test("expand follows guide order and reads a star", …)        // expand(["motion/rules","motion"]) → ["motion","motion/rules"]; expand(["motion/*"]) has 4 blocks
test("expand names an unknown address", …)                    // throws /no-such/
test("every block of the guide belongs to exactly one page", …) // over pages: expand(page.guide); every address claimed once; lists the unclaimed and the doubled in the message
test("a page renders only blocks it covers", …)
test("a guide page's outline nests the guide's headings", …)  // outlineOf(pageAt("/start")) has "adoption" with 4 children
test("a page's plain text carries its blocks word for word", …) // markdownOf(pageAt("/motion")) includes the line "| `duration-fast` | 150ms | Hover, button press, small state changes (default) |"
// pages.test.mjs
test("lists 27 pages with unique paths and names", …)
test("every page has a line under 90 characters with no full stop", …)
test("pageAt ignores a trailing slash and throws on an unknown path", …)
test("neighbours walk the sidebar order and stop at its ends", …) // neighbours("/").previous === undefined; neighbours("/colors").previous.path === "/principles"; neighbours("/dither").next === undefined; Header pages have neither
test("section ids are unique within a page", …)
test("Colors lists the nine scales of the token file", …)     // reads packages/ui/src/lib/tokens.json
```

- [ ] **Step 2: Run** `cd apps/design && node --test tests/pages.test.mjs tests/guide.test.mjs`. Expected: FAIL, modules not found.

- [ ] **Step 3: Implement** both modules.

- [ ] **Step 4: Run** the same command. Expected: PASS. Fix addresses until "exactly one page" passes.

- [ ] **Step 5: Commit** `feat(design): add the page list and cut the guide into blocks`.

### Task 5: Token rows and copy formats

**Files:**
- Create: `apps/design/src/site/tokens.ts`, `apps/design/src/site/formats.ts`
- Create: `apps/design/tests/tokens.test.mjs`, `apps/design/tests/formats.test.mjs`

**Interfaces:**
- Produces, from `formats.ts`:

```ts
export const FORMATS = ["class", "variable", "value", "hex", "swift"] as const;
export type FormatId = (typeof FORMATS)[number];
export type Copies = { readonly class: string } & Partial<Record<Exclude<FormatId, "class">, string>>;
export const FORMAT_LABELS: Record<FormatId, string>; // Class, Variable, Value, Hex, Swift
export function readFormat(stored: unknown): FormatId;                 // anything else is "class"
export function pick(copies: Copies, format: FormatId): { readonly format: FormatId; readonly text: string }; // falls back to class
export function nextFormat(current: FormatId, offered: readonly FormatId[], step: 1 | -1): FormatId;     // wraps; a current that is not offered starts from the first
```

- Produces, from `tokens.ts`:

```ts
export type TokenKind = "color" | "role" | "radius" | "duration" | "ease" | "font" | "layer" | "type";
export interface TokenRow { readonly kind: TokenKind; readonly name: string; readonly copies: Copies; readonly hint: string }
export interface Scale { readonly key: string; readonly name: string; readonly shades: readonly (TokenRow & { readonly step: number; readonly light: boolean; readonly onDark: number; readonly onLight: number; readonly usedBy: readonly string[] })[] }
export function scales(file: TokenFile): Scale[];          // nine, in the token file's order
export function roleRows(file: TokenFile): (TokenRow & { readonly dark: string; readonly light: string })[]; // the public roles
export function radiusRows(file), durationRows(file), easeRows(file), fontRows(file), layerRows(file), typeRows(file): TokenRow[];
export function allTokens(file: TokenFile): TokenRow[];    // every row above, plus the three bruh colors
```

  Exact strings, with `persimmon-500`, `accentFill`, `grape`, `fast`, `standard`, `krypton`, `popover` and `body-sm` as the examples:

| Kind | class | variable | value | hex | swift |
|---|---|---|---|---|---|
| color | `bg-persimmon-500` | `var(--color-persimmon-500)` | `oklch(0.670 0.151 55.28)` | `#da7825` | `BruhsPalette.persimmon500` |
| role | `bg-accent-fill` (its `property`) | `var(--role-accent-fill)` | | | `BruhsColor.accentFill` |
| radius | `rounded-grape` | `var(--radius-grape)` | `0.5rem` | | `BruhsRadius.grape`, none for `orb` |
| duration | `duration-fast` | `var(--duration-fast)` | `150ms` | | `BruhsMotion.fast` |
| ease | `ease-standard` | `var(--ease-standard)` | `cubic-bezier(0.2, 0, 0, 1)` | | |
| font | `font-krypton` | `var(--font-krypton)` | | | |
| layer | `z-popover` | `var(--z-popover)` | | | |
| type | `text-body-sm` | | | | |

  A role's `dark` and `light` are words: a token name, `persimmon-500/16` for an alpha, `longan-800 + longan-700` for a mix. `light` on a shade is true at OKLCH lightness 0.6 or more. `onDark` and `onLight` are contrast ratios against `longan-950` and `longan-50`, from `contrast` in `@bruhs/theme/oklch`. `usedBy` lists the utilities of public roles whose dark or light value names the shade.

- [ ] **Step 1: Write the failing tests.** They read `packages/ui/src/lib/tokens.json` and `apps/storage/native/Sources/Pith/Theme/BruhsTokens.swift`.

```js
// formats.test.mjs
test("readFormat keeps a known format and turns anything else into class", …) // "hex"→"hex"; "oklch", "", null, 3, {} → "class"
test("pick falls back to class without changing the choice", …) // pick({class:"z-popover",variable:"var(--z-popover)"},"hex") → {format:"class", text:"z-popover"}
test("nextFormat wraps and skips formats a page lacks", …)      // ("swift",["class","variable","swift"],1)→"class"; ("hex",["class","variable"],1)→"class"; ("class",[…],-1)→ last
// tokens.test.mjs
test("every example string in the table", …)                     // the eight rows above, asserted exactly
test("nine scales of eleven shades", …)
test("29 public roles and no internal one", …)
test("every swift string names a member of the Swift file", …)   // BruhsPalette.x → /static let x\b/ inside enum BruhsPalette; same for BruhsColor, BruhsRadius, BruhsMotion
test("orb has no swift and an easing has none", …)
test("persimmon-500 reads 6.0 on dark, 2.8 on light, and four roles use it", …) // usedBy deepEquals ["accent-fill","accent-soft","selection","chart-fill"]
test("allTokens has one row per token and no doubled name within a kind", …)
```

- [ ] **Step 2: Run** `node --test tests/formats.test.mjs tests/tokens.test.mjs`. Expected: FAIL, modules not found.
- [ ] **Step 3: Implement** both modules.
- [ ] **Step 4: Run** the same command. Expected: PASS.
- [ ] **Step 5: Commit** `feat(design): derive token rows and copy formats from the token file`.

### Task 6: Matching and the search index

**Files:**
- Create: `apps/design/src/site/match.ts`, `src/site/classes.ts`, `src/site/search-index.ts`, `src/site/load.ts`, `src/pages/search.json.ts`
- Create: `apps/design/tests/match.test.mjs`, `tests/search-index.test.mjs`

**Interfaces:**
- Consumes: `pages`, `outlineOf`, `cutGuide`, `allTokens`, `Copies`.
- Produces:

```ts
// match.ts
export function score(query: string, name: string, also?: readonly string[]): number; // 0 is no match
export function matches(query: string, haystack: string): boolean;                     // the page filter
// classes.ts
export function classesIn(css: string): string[];                                      // names in components.css before the forced-colors block, in order, once each
export const CLASS_PAGES: Readonly<Record<string, string>>;                            // class → "/buttons#tones"; every class has one
// search-index.ts
export interface SearchRecord { readonly k: "page" | "section" | "token" | "class"; readonly n: string; readonly a?: readonly string[]; readonly h: string; readonly u: string; readonly c?: Copies; readonly w?: string }
export function buildIndex(input: { pages: readonly PageEntry[]; blocks: readonly GuideBlock[]; tokens: readonly TokenRow[]; classes: readonly string[] }): SearchRecord[];
export function search(records: readonly SearchRecord[], query: string, perGroup?: number): { readonly kind: SearchRecord["k"]; readonly results: readonly SearchRecord[] }[];
// load.ts — the one module with Vite-only imports
export const guide: { opening: string; blocks: readonly GuideBlock[] };
export const tokenFile: TokenFile;
export const componentsCss: string;
export const changelog: string;
```

  - Scoring: split the query on spaces. Each term scores against the name and each `also` string: 4 for equal, 3 for a prefix, 2 for a prefix of a part after `-`, `/`, `.` or a space, 1 for a match inside. A term that matches nothing makes the whole score 0. The score is the sum, plus 1 when the name's length equals the query's. Case is ignored. No regular expression is built from the query.
  - `w` is what to draw beside a token: a CSS color for a color or role (`var(--color-persimmon-500)`, `var(--role-accent)`), absent otherwise.
  - `h` is the page's name for a section, token or class, and the group for a page. `u` is the address with its anchor: a shade is `/colors#persimmon-500`, a role `/roles#accent-fill`, a class its `CLASS_PAGES` entry.
  - `search` returns groups ordered by their best score, each with at most `perGroup` (default 6) results ordered by score then name. An empty or all-space query returns `[]`.
  - `search.json.ts` is prerendered and returns `buildIndex(...)` as JSON with `Cache-Control: public, max-age=300`.

- [ ] **Step 1: Write the failing tests.**

```js
// match.test.mjs
test("ranks equal over prefix over part over inside", …)   // score("btn","btn") > score("btn","btn-primary") > score("primary","btn-primary") > score("rim","btn-primary") > 0
test("every term must match", …)                           // score("pers 5","persimmon-500") > 0; score("pers zz","persimmon-500") === 0
test("matches other strings", …)                           // score("da78","persimmon-500",["#da7825"]) > 0
test("survives odd input", …)                              // "", "   ", "[", "(", "\\", "a".repeat(500) → a number, no throw; "" and "   " → 0
// search-index.test.mjs
test("has a record for every page, section, token and class", …) // counts equal pages.length, the sum of outline entries and children, allTokens().length, classesIn().length
test("every class has a page that exists", …)
test("pers 5 finds persimmon-500 first among tokens", …)
test("soft finds four roles, two classes and the Soft badge section", …)
test("a token record carries its copies and a class record its class", …)
test("an empty query returns nothing", …)
test("the index is under 30KB compressed", …)              // gzipSync(JSON.stringify(index)).length < 30_000
```

- [ ] **Step 2: Run** `node --test tests/match.test.mjs tests/search-index.test.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement.** If the index is over budget, shorten keys of `c` to one letter each before trimming data, and ledger the change.
- [ ] **Step 4: Run** the same command. Expected: PASS. Then `pnpm run build` and `ls dist/client/search.json dist/search.json 2>/dev/null`. Expected: the file exists in the build output. Note which directory the adapter writes pages to. Later tasks call it `$OUT`.
- [ ] **Step 5: Commit** `feat(design): build the search index from the page list and the token file`.

### Task 7: The shell

**Files:**
- Create: `apps/design/src/site/icons.ts`, `src/components/Icon.astro`, `src/layouts/Shell.astro`, `src/components/shell/{Header,Sidebar,Contents}.astro`, `src/components/{Page,Section}.astro`, `src/scripts/contents.ts`
- Modify: `apps/design/src/styles/global.css`, `src/pages/index.astro`, `package.json`
- Create: `apps/design/tests/built.test.mjs`

**Interfaces:**
- Consumes: `pages`, `GROUPS`, `pageAt`, `neighbours`, `outlineOf`, `guide`.
- Produces:
  - `<Icon name size? class? />`. `size` is `16` (Phosphor bold, the default) or `20` (regular). Names: `search`, `moon`, `sun`, `monitor`, `contrast`, `copy`, `check`, `link`, `list`, `close`, `caret-right`, `caret-down`, `caret-up-down`, `filter`, `file`, `code`, `hash`, `arrow-left`, `arrow-right`, `external`, `play`, `pause`. An unknown name throws. `icons.ts` holds the path data, copied from Phosphor Icons (MIT), with its license notice at the top of the file.
  - `<Shell path>` renders the document. Its `<main id="content">` holds the slot. The first element in `<body>` is a link, "Skip to content", to `#content`, visible only while it has focus.
  - `<Page>` wraps a page's content. It reads the page from `Astro.url.pathname` and renders the group above the title, the title in `text-display-lg` for a specimen and `text-display-sm` otherwise, a `lead` slot in `text-body-lg text-fg-secondary max-w-[58ch]`, a `toolbar` slot, the default slot, then previous and next links. Below `xl` and from `lg` it renders the contents as a closed `<details>` under the lead.
  - `<Section id>` renders `<section aria-labelledby={id}>` with an `<h2 id>` in `text-h2`, or `<h3 id>` in `text-h3` when the id is a child entry, followed by a link to itself with `aria-label="Link to <title>"`. An id the page's outline lacks throws, naming the page and the id.
  - Markers for tests and scripts: `data-shell` on `<body>`, `data-sidebar`, `data-contents`, `data-page-main` on `<main>`.
- The contents column marks the section in view with `aria-current="location"`, set by `contents.ts`.

- [ ] **Step 1: Write the failing test** in `tests/built.test.mjs`. It reads built HTML from `$OUT` and skips with a clear message when there is no build.

```js
const MOVED = ["/"];   // grows with each task that moves pages; Task 12 replaces it with every page
for (const path of MOVED) {
  test(`${path} is in the shell`, …)                 // has data-shell, one <h1> equal to the page's name, <title> "<name> | Bruhs" ("Bruhs" for "/")
  test(`${path} links every page from its sidebar`, …) // inside [data-sidebar]: an <a href> per sidebar page, in order; exactly one aria-current="page"
  test(`${path} renders exactly its outline`, …)     // ids of h2[id], h3[id] inside [data-page-main], in order, deepEqual the ids of outlineOf(page)
  test(`${path} lists its sections when it has two or more`, …) // [data-contents] holds an <a href="#id"> per entry
  test(`${path} links each heading to itself`, …)
  test(`${path} has previous and next as the list says`, …)
}
```

- [ ] **Step 2: Run** `pnpm run build && node --test tests/built.test.mjs`. Expected: FAIL, no `data-shell`.

- [ ] **Step 3: Build the shell as drawn.** Header 52px with the Bruh, "Bruhs" in Krypton, the version from `tokenFile.version` as major and minor linking to `/changelog`, a search button reading "Search pages, tokens and classes" with `⌘` `K` keys, and links to Agents and Changelog. Leave the theme controls to Task 8 and the dialogs to Tasks 13 and 14: the search button gets `data-open-search`. Sidebar 232px with a hairline on its right, groups in `GROUPS` order, the current page with `bg-surface text-fg` and a 2px `bg-accent-fill` bar. Contents 224px with a hairline on its left, then "Copy for an agent" and "View as Markdown" linking to the page's `.md`. Sidebar and contents are `sticky` under the header with their own scroll. The whole shell sits in a wrapper capped at `96rem`. Keep `<ClientRouter />` and give the sidebar `transition:persist`.

  Move `/` onto it: keep its tiles, on role utilities, with each tile's name and line from the page list, new tiles for Roles and Dither, and the Start and Guidelines pages as two rows of links.

  Change `package.json`: `"check": "astro check && bruhs-theme-lint src && pnpm run build && pnpm run test"`.

- [ ] **Step 4: Run** `pnpm run build && node --test tests/built.test.mjs`. Expected: PASS. Then `pnpm run check`. Expected: exit 0.

- [ ] **Step 5: Look at it.** Capture `/` at 1280 and 1536 in headless Chrome and compare with the mockup's first frame. Fix what differs in spacing or type role.

- [ ] **Step 6: Commit** `feat(design): add the shell and move the overview into it`.

### Task 8: Theme and contrast

**Files:**
- Create: `apps/design/src/site/appearance.ts`, `src/components/shell/ThemeSwitch.astro`, `src/scripts/appearance.ts`
- Modify: `src/layouts/Shell.astro`, `src/components/shell/Header.astro`
- Create: `apps/design/tests/appearance.test.mjs`

**Interfaces:**
- Produces:

```ts
export type Theme = "dark" | "light" | "system";
export type Contrast = "more" | "standard";
export const THEME_KEY = "bruhs-theme", CONTRAST_KEY = "bruhs-contrast", FORMAT_KEY = "bruhs-format", KEYS_KEY = "bruhs-single-keys";
export function readTheme(stored: unknown): Theme;                       // anything else is "dark"
export function readContrast(stored: unknown): Contrast | null;         // anything else is null
export function nextTheme(theme: Theme): Theme;                          // dark, light, system, dark
export function nextContrast(attribute: Contrast | null, systemWantsMore: boolean): Contrast | null;
export function remembered(storage: Pick<Storage, "getItem"> | undefined, key: string): string | null; // null when storage is missing or throws
```

  `nextContrast` flips what is in effect, and returns `null` when the result equals what the system asks for.
- Produces: `data-theme` and `data-contrast` on `<html>`, set before first paint by an inline script in `<head>` that reads the two keys with the same rules, and again on `astro:after-swap`. Buttons carry `data-set-theme="dark|light|system"` and `data-toggle-contrast`. A `bruhs:theme` event on `document` carries `{ theme, contrast }` after any change.

- [ ] **Step 1: Write the failing tests.**

```js
test("readTheme keeps the three themes and turns anything else dark", …) // "purple", "", null, 1 → "dark"
test("nextTheme cycles dark, light, system", …)
test("the contrast toggle turns it on when the system is standard", …)   // nextContrast(null,false) === "more"
test("the toggle leaves no override when it returns to the system's choice", …) // nextContrast("more",false) === null; nextContrast("standard",true) === null
test("the toggle turns it off when the system asks for more", …)         // nextContrast(null,true) === "standard"
test("remembered returns null when storage throws or is missing", …)
```

- [ ] **Step 2: Run** `node --test tests/appearance.test.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement.** Remove `scheme-only-dark` from `<html>`. The switch is a `.segmented` of three icon buttons with `aria-label`s Dark, Light and System and `aria-pressed`. The toggle is a ghost icon button with `aria-label="Increase contrast"` and `aria-pressed` showing what is in effect.
- [ ] **Step 4: Run** the tests. Expected: PASS. Then build, open `/` in headless Chrome, and check: no attribute gives dark; `localStorage["bruhs-theme"]="light"` set before load gives a light first paint with no dark frame in a trace screenshot; `"purple"` gives dark.
- [ ] **Step 5: Commit** `feat(design): add the theme switch and the contrast toggle`.

### Task 9: Demos, and the component pages

**Files:**
- Create: `apps/design/src/site/highlight.ts`, `src/components/Demo.astro`, `src/styles/highlight.css`
- Modify: `src/pages/{buttons,forms,badges,overlays,feedback,code}.astro`
- Create: `apps/design/tests/demo.test.mjs`; Modify: `tests/built.test.mjs`

**Interfaces:**
- Produces: `<Demo code previewClass? theme? note? />`. It renders `code` as the demo with `set:html`, and under it the same string highlighted, with a "Copy HTML" button carrying `data-copy-text={code}`. `theme="dark"` wraps the demo in `data-theme="dark"` on `bg-canvas`, and `note` prints one line under it. `Demo` takes no slot.
- Produces: `highlight(code: string, lang: "html" | "css" | "tsx" | "swift" | "bash"): Promise<string>`, shiki with a CSS-variables theme whose colors are set from roles in `highlight.css`: tags and attribute names `--role-text-secondary`, values and strings `--role-accent`, punctuation `--role-text-tertiary`, comments `--role-text-tertiary`.

- [ ] **Step 1: Write the failing tests.**

```js
// demo.test.mjs
test("no page gives a demo its markup twice", …)     // in src/pages and src/components: no "<Example", every "<Demo" tag is self-closing
test("the old example component is gone", …)         // src/components/Example.astro does not exist
// built.test.mjs: add the six paths to MOVED, and
test("a demo's code is its markup", …)               // for each [data-demo]: the text of its <code>, unescaped, equals the innerHTML of its [data-demo-preview] with whitespace collapsed
test("dark-only recipes sit in a dark island", …)    // on /badges and /forms: every [data-demo] whose code has /(pandan|durian|lychee|blueberry|mangosteen|dragonfruit|persimmon)-\d/ has a [data-theme="dark"] preview and a note
```

- [ ] **Step 2: Run** `node --test tests/demo.test.mjs && pnpm run build && node --test tests/built.test.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement** `Demo` and `highlight`, then move the six pages: `Shell`, `Page`, `Section` by id, every example as a `Demo`, role utilities throughout. Prose keeps its words. Where a demo needs script to open something, the script is part of its `code`.
- [ ] **Step 4: Run** the same commands. Expected: PASS. Capture each page in dark and light at 1280 and read each for anything unreadable.
- [ ] **Step 5: Commit** `feat(design): draw each demo from its own code and move the component pages`.

### Task 10: Bands, rows and copying

**Files:**
- Create: `apps/design/src/components/{Band,TokenRows,Toolbar}.astro`, `src/scripts/shade.ts`
- Modify: `src/scripts/copy.ts`, `src/pages/colors.astro`; Create: `src/pages/roles.astro`
- Modify: `tests/built.test.mjs`; Create: `tests/copy.test.mjs`

**Interfaces:**
- Consumes: `scales`, `roleRows`, `Copies`, `pick`, `readFormat`, `FORMAT_KEY`, `remembered`.
- Produces: every copyable element carries `data-copy` with its `Copies` as JSON, `data-filter` with the lowercased strings a filter matches, and an `id` equal to its token name. A shade also carries `data-shade` with `{ onDark, onLight, usedBy }`.
- Produces: `<Toolbar filter formats labels? />`. `filter` is the placeholder, such as "Filter colors". `formats` is the list this page offers. `labels` renames a format for this page, such as `{ value: "OKLCH" }`. It renders the filter input with `data-filter-input`, a count in `data-filter-count`, and a `.segmented` with one `data-set-format` button per format. It sticks under the header from `lg`.
- Produces: `<Band scale />`, as drawn: eleven buttons in a row 104px tall, the name in `text-display-sm` in the scale's 950, the use at the right in its 100 at 80%, numbers in 950 or 50 at 70% by `light`. Below `sm` two rows, 50 to 500 and 600 to 950, each 72px. After it an empty `data-shade-panel`, hidden.
- Produces: `<TokenRows columns rows />`. A header row, then one `<button class="token-row">` per row in a grid. The first cell is the token's name.
- Produces, in `copy.ts`: `copyMessage(result: "copied" | "failed", text: string): string`, giving `Copied <text>` and `Copy failed. Select the text and copy it yourself.` A click on `[data-copy]` copies `pick(copies, stored).text`, sets `data-copied` for 1.5 seconds and announces the message in `#copy-status`. `[data-copy-text]` copies its text as is. A click on `[data-set-format]` stores the format, sets `aria-pressed` across the page and fires `bruhs:format`.
- Produces, in `shade.ts`: a click on a shade also fills and shows its band's panel with one row per format, each with its own copy button, the two "as text" chips and "Used by", and sets `aria-expanded`. Opening one closes the other. Escape closes it and returns focus to the shade. A copy value wraps and is never truncated.

- [ ] **Step 1: Write the failing tests.**

```js
// copy.test.mjs
test("the message names what was copied", …)             // copyMessage("copied","bg-persimmon-500") === "Copied bg-persimmon-500"
test("a refused clipboard says how to go on", …)         // copyMessage("failed","x") === "Copy failed. Select the text and copy it yourself."
// built.test.mjs: add "/colors" and "/roles" to MOVED, and
test("/colors has nine bands of eleven shades, each with every format", …) // 99 [data-copy] buttons with ids; JSON has class, variable, value, hex, swift
test("/roles has a row per public role", …)              // 29 rows; ids equal the utilities
test("every copyable has an id that search can point at", …) // for each token record whose u starts with /colors or /roles: the built page has that id
```

- [ ] **Step 2: Run** them. Expected: FAIL.
- [ ] **Step 3: Implement.** Colors: bands under Accents and Neutrals, each band's `<Section>` the scale's child entry, then the three rendered guide blocks (Task 12 adds the component; leave a slot named in a comment). Roles: one `TokenRows` per group with columns Role, Dark, Light and Use for, the values as a 20px chip on that appearance's canvas beside the words. The role's use comes from the guide's roles table: parse it in `load.ts` into `roleUses: Record<string, string>` and fail the build when a public role has none.
- [ ] **Step 4: Run** the tests and a build. Expected: PASS. In headless Chrome on `/colors`: click `#persimmon-500`, read the clipboard, expect `bg-persimmon-500`; the panel shows five rows; set the format to Hex and click again, expect `#da7825`. With the clipboard denied, `#copy-status` holds the failure sentence and the panel still shows the values.
- [ ] **Step 5: Commit** `feat(design): add bands, token rows and copying in five formats`.

### Task 11: The other specimen pages and their two tools

**Files:**
- Modify: `src/pages/{appearance,typography,icons,radius,spacing,elevation,surfaces,motion,bruhs,dither}.astro`, `src/components/{KitchenSink,LogoShowcase,CodeViewer}.*`
- Create: `apps/design/src/site/curve.ts`, `src/scripts/{type-tester,motion}.ts`, `tests/curve.test.mjs`
- Modify: `tests/built.test.mjs`

**Interfaces:**
- Produces: `curvePath(curve: readonly [number, number, number, number], size: number): string`, an SVG path from the bottom left to the top right of a `size` square with y pointing up, such as `M0,100 C20,100 0,0 100,0` for `[0.2, 0, 0, 1]` at 100. `parseCurve("cubic-bezier(0.2, 0, 0, 1)")` gives the four numbers.
- Each page leads with its scale drawn large and wall to wall: Typography sets each family's name in that family at `text-display-lg`; Radius draws each corner large; Spacing draws its patterns as bars; Elevation and Surfaces show their levels side by side; Motion draws each easing's curve.
- Tables are `TokenRows` from `tokens.ts`: no value on these pages is typed by hand if the token file has it.
- Typography's tester: one input, "Type to try your own text", sets the text of every `[data-specimen]` and keeps it in `sessionStorage`.
- Motion: each duration and easing row has a Play button. Each easing has a range input that scrubs a dot along its curve and a bar along a track. Nothing plays on hover. With reduced motion, Play still plays.

- [ ] **Step 1: Write the failing tests.**

```js
// curve.test.mjs
test("draws the standard curve", …)       // curvePath([0.2,0,0,1],100) === "M0,100 C20,100 0,0 100,0"
test("draws an overshoot above the box", …) // curvePath([0.34,1.56,0.64,1],100) === "M0,100 C34,-56 64,0 100,0"
test("parses a cubic-bezier", …)          // parseCurve("cubic-bezier(0.23, 1, 0.32, 1)") deepEquals [0.23,1,0.32,1]; a string that is not one throws
// built.test.mjs: add the ten paths to MOVED, and
test("no specimen page types a value the token file holds", …) // in src/pages: no literal of any duration ("150ms"), easing or radius value outside a Demo's code
test("/motion has a Play button on every row and no hover-only motion", …) // no "group-hover:" in the built page's motion rows
```

- [ ] **Step 2: Run** them. Expected: FAIL.
- [ ] **Step 3: Implement** page by page. `LogoShowcase` and `CodeViewer` move onto role utilities and stay React.
- [ ] **Step 4: Run** the tests and a build. Expected: PASS. Capture each page in dark and light at 390 and 1280.
- [ ] **Step 5: Commit** `feat(design): move the specimen pages and add the type tester and curves`.

### Task 12: Guide pages, Agents, Changelog and plain text

**Files:**
- Create: `src/components/{Prose,GuideBlocks}.astro`, `src/styles/prose.css`, `src/pages/[guide].astro`, `src/pages/changelog.astro`, `src/pages/[page].md.ts`
- Modify: `src/pages/agents.astro`, `src/pages/{colors,typography,dither}.astro`, `src/layouts/Shell.astro`
- Delete: `src/layouts/BaseLayout.astro`, `src/components/{Sidebar,CopiedOverlay,ColorCard,NeutralColorRow,FontSample,TypographyScale,CopyLLMsButton}.*`, `src/data/{colors,typography,fonts,index}.ts`, `src/utils/theme-tokens.ts`
- Modify: `tests/built.test.mjs`

**Interfaces:**
- Consumes: `expand`, `outlineOf`, `markdownOf`, `guide`, `changelog`, `highlight`.
- Produces: `<GuideBlocks addresses />` renders each block as a `<Section>` with its markdown through `marked`, code through `highlight`, inside `<Prose>`. `prose.css` holds the long-text rules from today's `agents.astro`, on roles, scoped to `.prose`.
- Produces: `[guide].astro` with `getStaticPaths` over pages of kind `guide`.
- Produces: `/changelog`, with each `## x.y.z (date)` as a section whose id is the version.
- Produces: `/agents`: its lead, a "Copy the guide" button with `data-copy-text` holding the whole guide, a "Read plain text" link to `/llms.txt`, then a `TokenRows`-style list of every page that covers guide blocks, linking to the page and to its `.md`.
- Produces: `[page].md.ts`, prerendered, one file per page: `/colors.md`, and `/index.md` for Overview. Overview's text is the guide's opening and a line per page. Changelog's is the changelog. Logo's is its line and the React code from `utils/logo-code.ts`. Each page's `<head>` has `<link rel="alternate" type="text/markdown" href>`.

- [ ] **Step 1: Write the failing tests** in `built.test.mjs`. Replace `MOVED` with every page's path, and add:

```js
test("every page has plain text at its address plus .md", …)   // the file exists; starts with "# <name>"
test("/motion.md carries the guide's durations table word for word", …)
test("every block of the guide can be read on some page", …)   // for each block: its page's built HTML contains the block's first sentence, tags stripped, or a hand-written section the page list names for it
test("/agents no longer holds the whole guide", …)             // its HTML is under 40KB and lists every guide page
test("/changelog has a section per version", …)                // ids include "0.6.0" and "0.5.0"
test("no page uses the old layout", …)                         // BaseLayout.astro is gone; every built page has data-shell
```

- [ ] **Step 2: Run** them. Expected: FAIL.
- [ ] **Step 3: Implement.** Add the rendered blocks to Colors, Typography and Dither. Delete the listed files once nothing imports them.
- [ ] **Step 4: Run** `pnpm run check`. Expected: exit 0, all tests pass.
- [ ] **Step 5: Commit** `feat(design): render the guide as pages and give every page plain text`.

### Task 13: Filter, keys and the bar

**Files:**
- Create: `apps/design/src/site/keys.ts`, `src/components/shell/{KeyBar,KeysDialog}.astro`, `src/scripts/{filter,keys}.ts`, `tests/keys.test.mjs`
- Modify: `src/layouts/Shell.astro`

**Interfaces:**
- Consumes: `matches`, `nextFormat`, `nextTheme`, `neighbours`, `KEYS_KEY`.
- Produces:

```ts
export type Action = "search" | "filter" | "format-next" | "format-previous" | "theme" | "previous-page" | "next-page" | "keys";
export interface KeyInput { readonly key: string; readonly meta: boolean; readonly ctrl: boolean; readonly alt: boolean; readonly shift: boolean; readonly target: "text" | "demo" | "other"; readonly singleKeys: boolean; readonly hasFilter: boolean }
export function actionFor(input: KeyInput): Action | null;
export function nextCell(key: string, index: number, columns: number, count: number): number; // ArrowLeft, ArrowRight, ArrowUp, ArrowDown, Home, End; stays put at an edge
```

  - `⌘K` and `Ctrl K` give `search` from any target. `/` gives `filter`, or `search` when `hasFilter` is false. `f` and `F` give the formats, `t` the theme, `[` and `]` the pages, `?` the keys. Single keys give `null` when `singleKeys` is false, when the target is `text` or `demo`, or when meta, ctrl or alt is held.
  - Rows and shades in a group share one tab stop. A group is `[data-rove]` with `data-rove-columns`. Arrow keys act only while focus is on a `[data-copy]` inside a group or in the filter, where ArrowDown moves to the first visible item. Hidden items are skipped.
- The filter hides items whose `data-filter` does not match, hides a band or a rows group with no match, and writes "5 of 29" into the count. Escape in the filter clears it; a second Escape returns focus to the page.
- `KeyBar`: fixed at the foot, 36px, from `lg` and only under `@media (pointer: fine)`. Left, the keys for this page: on a page with a toolbar `/` Filter, the four arrows Move, `Enter` Copy, `F` Format, `T` Theme, `?` Keys; elsewhere `⌘` `K` Search, `T` Theme, `[` Previous page, `]` Next page, `?` Keys. While a copyable has focus, "Copy" is followed by what Enter will copy. Right, "Copies as" and "Theme" with their values, following `bruhs:format` and `bruhs:theme`. The page leaves 36px at its end for it.
- `KeysDialog`: a `<dialog class="dialog">` listing the nine rows of the spec's key table, and a switch "Single-key shortcuts" stored under `KEYS_KEY`.

- [ ] **Step 1: Write the failing tests** in `keys.test.mjs`.

```js
test("Command K and Control K open search from anywhere, even a text field", …)
test("slash filters where there is a filter and searches where there is none", …)
test("single keys do nothing while typing, in a demo, with a modifier, or when switched off", …) // each of the four, for "f", "t", "[", "]", "?", "/"
test("Shift F goes back a format", …)
test("arrows move within a band of eleven and between bands", …) // nextCell("ArrowRight",10,11,22)===10; ("ArrowDown",5,11,22)===16; ("ArrowUp",5,11,22)===5; ("End",3,11,22)===21
test("arrows in a list of rows move one at a time", …)           // columns 1
```

- [ ] **Step 2: Run** `node --test tests/keys.test.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** the tests, then in headless Chrome on `/roles`: press `/`, type `acc`, expect 5 visible rows and "5 of 29"; ArrowDown then Enter copies `bg-accent`; `F` changes the bar to "Copies as Variable"; `T` sets `data-theme="light"`. On `/buttons`, focus a button inside a demo and press `t`: the theme does not change.
- [ ] **Step 5: Commit** `feat(design): add the page filter, the keys and the bar`.

### Task 14: Search

**Files:**
- Create: `src/components/shell/SearchDialog.astro`, `src/scripts/search.ts`
- Modify: `src/layouts/Shell.astro`

**Interfaces:**
- Consumes: `search`, `pick`, `FORMAT_LABELS`, the `search.json` endpoint, `data-open-search`, the `search` action.
- Produces: a `<dialog class="dialog">` 40rem wide near the top, as drawn: an input, results in groups titled Tokens, Classes, Sections and Pages with a count, rows 40px with a swatch, code mark or hash at the left and the page's name at the right, and a foot showing the keys and "Copies as". The index is fetched once, on focus or hover of a search button or on the `search` action, and kept in memory. Matched letters are in `text-accent`. The focused row shows what Enter does: "Copy <text>" for a token or class, "Open" for a page or section. `⌘ Enter` or `Ctrl Enter` opens a token's or class's page at its anchor. A query with no result says "Nothing matches <query>." Before the index arrives it says "Loading". A failed fetch says "Search could not load. Check your connection and try again." with a "Try again" button.
- Arriving at an address with an anchor that is a token scrolls it into view and focuses it.

- [ ] **Step 1: Write the failing test** in `built.test.mjs`.

```js
test("every page has one search dialog and at least one button that opens it", …)
test("search results would land on a real element", …) // for every record: the page at u exists in the build and, when u has an anchor, the page has that id
```

- [ ] **Step 2: Run** it. Expected: FAIL on the first test. If the second fails, fix the ids, not the test.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** the tests, then in headless Chrome: `⌘K`, type `soft`, expect groups Tokens 4, Classes 2, Sections 1; Enter copies `bg-accent-soft`; `⌘ Enter` on `btn-soft` lands on `/buttons#tones`; typing `[` or 500 letters throws nothing in the console.
- [ ] **Step 5: Commit** `feat(design): add search over pages, sections, tokens and classes`.

### Task 15: The phone

**Files:**
- Create: `src/components/shell/{Dock,PagesSheet}.astro`, `src/scripts/dock.ts`
- Modify: `src/layouts/Shell.astro`, `src/components/{Toolbar,Page}.astro`

**Interfaces:**
- Produces, below `lg`, as drawn in the mockup's last frames:
  - No header. A brand row, not sticky: the Bruh, "Bruhs", and the version at the right.
  - `Dock`: a `<nav aria-label="Site">` fixed 16px above the foot, or above the safe area when that is larger, centred. One pill, `surface-floating rounded-orb p-1`, with three parts 40px tall: the page's name between a list icon and an up-down caret, which opens the sheet; a search button; and, on a page with a toolbar, the copy format, which opens a menu of that page's formats. Each part's hit area is at least 44px. It is early in the document so a screen reader meets it before the page.
  - `PagesSheet`: a `<dialog>` that rises from the foot with a top radius of `mango`, at most 85% of the screen's height. A grabber, a `.segmented` with "Pages" and "On this page", a Close button, the pages in two columns under their groups with each row 44px, then Agents and Changelog, and at its foot the theme switch with labels and the contrast toggle.
  - The dock hides while a text field has focus. The page leaves 80px at its end below `lg`.
  - With script off, the page's name in the dock is a link to `#pages`, a plain list of every page at the foot of the page that is visually hidden once script runs.
  - The toolbar below `lg` holds the filter alone, 44px tall, and does not stick.

- [ ] **Step 1: Write the failing tests** in `built.test.mjs`.

```js
test("every page has a dock that names it and a sheet that lists every page", …) // [data-dock] contains the page's name; [data-pages-sheet] has an <a> per sidebar page plus Agents and Changelog
test("with script off the dock still leads to every page", …)  // the dock's first control is an <a href="#pages">; #pages lists every page
```

- [ ] **Step 2: Run** them. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** the tests. In headless Chrome at 390 by 844 with touch emulated on `/colors`: the dock is visible and nothing else is fixed; tapping the page's name opens the sheet; choosing "On this page" lists the sections; tapping the format opens five choices; focusing the filter hides the dock; every control in the dock and the sheet measures at least 44px in both directions. Capture `/colors` and the open sheet in dark and light.
- [ ] **Step 5: Commit** `feat(design): steer the site from a dock on a phone`.

### Task 16: Descriptions and cards

**Files:**
- Create: `apps/design/src/site/card.ts`, `src/pages/og/[page].png.ts`
- Modify: `src/layouts/Shell.astro`, `apps/design/package.json`, `pnpm-lock.yaml`

**Interfaces:**
- Produces: in every page's `<head>`: `<meta name="description">` with the page's line and a full stop, a canonical link to `https://design.bruhs.dev<path>`, `og:title`, `og:description`, `og:type` of `website`, `og:image` and `twitter:card` of `summary_large_image`. Set `site: "https://design.bruhs.dev"` in `astro.config.mjs`.
- Produces: `renderCard(input: { name: string; line: string; group: string; strip?: readonly string[] }, fonts: { krypton: Buffer; neon: Buffer }): Promise<Uint8Array>`, a 1200 by 630 PNG on `longan-950`: the Bruh at 96px, the page's name in Krypton at 120px in `rambutan-100`, its line in Neon at 36px in `rambutan-400`, the group above the name, and along the foot a band 96px tall of the `strip` colors as hex, wall to wall. Colors passes its nine 500 shades. Other specimen pages pass the persimmon scale. `card.ts` imports nothing from Astro.
- Produces: `og/[page].png.ts`, prerendered, one PNG per page, named by the page's last path part, and `index.png` for Overview.

- [ ] **Step 1: Write the failing tests** in `built.test.mjs`.

```js
test("every page has a description, a canonical address and a card", …) // description ends with "."; og:image points at a file that exists in the build
test("every card is a 1200 by 630 PNG under 150KB", …)                 // read the PNG header's width and height
```

- [ ] **Step 2: Run** them. Expected: FAIL.
- [ ] **Step 3: Implement.** Add `satori` and `@resvg/resvg-js` as devDependencies of `apps/design` with `pnpm add -D --filter design`. Give satori the package's `.woff` files. Render one card and look at it: if the type renders at a weight other than the one asked for, cut static instances of Krypton at 300 and Neon at 400 with `fonttools varLib.instancer` into `apps/design/src/assets/card-fonts/`, use those, and ledger the ruling.
- [ ] **Step 4: Run** `pnpm run check`. Expected: exit 0. Read three cards as images: Overview, Colors and Buttons.
- [ ] **Step 5: Commit** `feat(design): give every page a description and a card`.

### Task 17: Light everywhere, and the budgets

**Files:**
- Modify: `apps/design/package.json`, any page or component the linter flags
- Modify: `tests/built.test.mjs`

**Interfaces:**
- Produces: `"check": "astro check && bruhs-theme-lint src --light && pnpm run build && pnpm run test"`.

- [ ] **Step 1: Write the failing tests** in `built.test.mjs`.

```js
test("a page that is not a tool ships under 30KB of script", …) // for every page but /bruhs: the sum of gzip sizes of its <script src> files and inline scripts is under 30_000
test("only the logo page loads React", …)                       // no other page references the react or client chunk
test("no page loads the search data before it is asked for", …) // no <link> or <script> names search.json
```

- [ ] **Step 2: Run** `bruhs-theme-lint src --light` and the tests. Expected: the linter lists every raw neutral left; note the count in the ledger.
- [ ] **Step 3: Fix each finding** with a role, or mark it with `bruhs-theme-ignore` and the reason where the palette is the subject: the neutral bands on Colors, the tones on Elevation and Surfaces where a tone is what is being shown, the logo's palettes. Bring any page over budget back under it.
- [ ] **Step 4: Run** `pnpm run check`. Expected: exit 0, `bruhs-theme-lint: clean` with `neutral` in its list.
- [ ] **Step 5: Commit** `feat(design): hold the site to roles and to its script budget`.

### Task 18: The passes

**Files:**
- Create, in the scratchpad only: a script that drives headless Chrome over every page
- Modify: whatever the passes find

- [ ] **Step 1: Widths and themes.** Capture every page at 320, 390, 768, 1024, 1280, 1536 and 1920, in dark and light. For each capture assert in the page: `document.documentElement.scrollWidth <= innerWidth`, and no element with text is clipped by an `overflow: hidden` ancestor narrower than its content. Read the captures at 320, 390 and 1280 in both themes for every page, and the rest for five pages.
- [ ] **Step 2: Touch.** At 390 with touch emulated, measure every `a`, `button`, `input`, `summary` and `[role]` control that is visible: width and height, or the size of its `::after` target, at least 44px. List the failures.
- [ ] **Step 3: Keyboard.** On Colors, Roles, Buttons and Get started: Tab from the top reaches the skip link first, then every control in a sensible order with a visible focus ring; the dialogs trap focus and return it; nothing is reachable only by pointer.
- [ ] **Step 4: Script off.** Load three pages with JavaScript disabled: the sidebar, contents, heading links, previous and next and demos work; the theme is dark; nothing is hidden waiting for a script.
- [ ] **Step 5: A second page.** Navigate from Colors to Roles by the sidebar without a reload: the filter, the keys, copying, search and the theme all still work, and the theme did not flash.
- [ ] **Step 6: Slow network.** Throttle to slow 3G on Colors and Buttons: text is readable before any font arrives, and the sidebar, contents and bar do not move when fonts land.
- [ ] **Step 7: Accessibility check.** Run axe-core on every page in dark and light. Expected: no serious or critical finding. Fix each one found.
- [ ] **Step 8: Odd conditions.** At 320 with the browser's text size at 200%: no copy value is cut off and the dock does not cover the only way forward.
- [ ] **Step 9: Fix, re-run the pass that failed, then run** `pnpm run check`. Expected: exit 0.
- [ ] **Step 10: Commit** each fix on its own, as `fix(design): …`.

### Task 19: The release notes and the whole repository

**Files:**
- Modify: `packages/ui/CHANGELOG.md`, `packages/ui/AGENTS.md` (section 1 and the linter's paragraph), `docs/superpowers/specs/2026-11-24-bruhs-complete-system-design.md`, `CLAUDE.md` only if it is tracked

- [ ] **Step 1: Write the 0.6.0 entry** at the top of `CHANGELOG.md`: the `neutral` rule and `--light`, the token file's new keys, the exported changelog, the guide's snippets on roles and its one spelling. Say that nothing in the stylesheet changed.
- [ ] **Step 2: Document `--light`** where the guide describes the linter, in one paragraph, and say the site is at `design.bruhs.dev` with plain text at each address plus `.md`.
- [ ] **Step 3: Mark project 2 built** in the programme document, in one sentence under its heading, and list anything left over.
- [ ] **Step 4: Run every check.**

Run: `pnpm run check:theme && pnpm run check:design && pnpm run check:www && pnpm run check:domains && pnpm run check:ai && pnpm run check:storage && pnpm run check:outside-site && pnpm run check:outside && pnpm run check:api`
Expected: each exits 0. A failure in a path this plan never touched is reported by name, not fixed.

- [ ] **Step 5: Commit** `docs(theme): describe 0.6.0`.

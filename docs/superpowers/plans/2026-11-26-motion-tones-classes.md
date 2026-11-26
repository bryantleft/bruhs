# Motion, Tones and the Recipe Classes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Put the first third of project 4 into `@bruhs/theme` and the site: a stylesheet without the components, four named ways to enter and leave, tones for every fruit, the seven recipes as classes, and the two changes to classes that already ship (chosen rows, and sizes under a finger).

**Architecture:** Everything is CSS in `packages/ui`, with no script. `index.css` becomes `base.css` plus `components.css`, so a site can take the tokens alone. A named animation is a Tailwind utility that reads the variables `duration-*` and `ease-*` already set. A tone is a utility that sets four variables, each picked for the appearance by four toggles the role generator writes, so a tone costs nothing until a page names it. A component class draws an icon on a pseudo-element with `@apply icon-<name>`. The site moves its Forms and Badges pages onto the classes and deletes its recipes.

**Tech Stack:** Tailwind CSS 4.3.4 (`@utility`, `@apply`, `@source inline`), Node 26 (`node --test`, type stripping), TypeScript, Astro 7 for the site, headless Chrome through `apps/design/tests/browser/drive.mjs` for browser tests and every picture.

**Spec:** `docs/superpowers/specs/2026-11-26-motion-and-components-design.md`. This plan covers its sections "Motion" (the utilities; the script's `leave()` is the next plan's), "Tones", "Classes that were recipes", "Under a finger", the rows in "What changes in what already ships", and "The package" (the stylesheet without the components, the linter, the token check, the guide). The look of every class is `docs/superpowers/specs/2026-11-26-motion-and-components/proto.css`: a rule moves from there into the package as written, unless this plan says otherwise. `tones.mjs` beside it holds the tone table.

The second plan adds the nine new components and the script. The third moves the site's playground and the apps.

## Global Constraints

- Class names are the design's, exactly: `badge`, `badge-outline`, `link`, `link-quiet`, `field`, `field-help`, `field-error`, `input-sm`, `select`, `select-sm`, `checkbox`, `radio`, `toggle`, `choice`, `tone-<fruit>` for the seven fruits, `tone-accent`, `tone-normal`, `tone-warning`, `tone-critical`, and `animate-{fade,rise,drop,pop}-{in,out}`.
- Every color is a role or a tone. Every radius is a fruit. No drop shadow. A raw palette token appears only inside the generated tone utilities.
- Browser floor: Safari 16.4, Chrome 111, Firefox 128, and Safari 17.0 for Pith's disk map. Anything newer only adds polish and fails soft.
- With `prefers-reduced-motion: reduce` no named animation runs. The spinner still slows, as today.
- Entering takes `duration-standard` on `ease-entrance`. Leaving takes `duration-fast` on `ease-exit`. A rise or a drop travels `--motion-distance`, 0.5rem. A pop starts from `--motion-pop`, 0.96.
- Tone rule: soft is the fruit's 500 at 16% in dark and 14% in light; soft text is 200, 800, 100 and 900 for dark, light, dark with increased contrast and light with it; ink is 400, 700, 300 and 800. Exceptions: lychee's soft is 12% in light; persimmon's soft text is 950 in light with increased contrast; durian's ink is 800 and 900 in the two light appearances and its soft text 900 and 950; dragonfruit's ink is 300 and 200 in the two dark ones. Floors: soft text 4.5:1 on its fill over every surface, ink 4.5:1 on every surface and 3:1 on its own soft fill.
- Dark apps keep their look apart from the design's list. Pith's disk map must match pictures taken before, pixel for pixel, apart from the disabled rows of its one list. Outside's site must match with no exception.
- `apps/storage/native/Sources/Pith/Theme/BruhsTokens.swift` and `apps/outside/src/theme/palette.ts` must come out byte for byte the same. The tones are not written to either.
- Under a coarse pointer a field or a row in a stack is at least 2.75rem tall, a control that stands alone keeps its look and takes a target at least 2.75rem tall, and `input-sm` and `select-sm` are set in 1rem type.
- The package is 0.8.0, unpublished. No push and no publish.
- Interface copy follows `packages/ui/AGENTS.md` section 17: sentence case, no bullets, dashes or separator glyphs in interface text. The guide, readme and changelog spell "color".
- Commits: Conventional Commits with the trailer `Assisted-by: Claude:claude-fable-5-2`, staged by explicit path. Never stage or edit `apps/storage/native/README.md`, `apps/storage/scanner/src/cleanup.rs`, `apps/storage/scanner/src/cleanup/`, `apps/storage/scanner/tests/mcp_tests.rs` or `apps/storage/tests/mcp-client.integration.ts`.
- Machine: put `<repo>/.superpowers/tools/node_modules/.bin` first in `PATH` for pnpm. Run builds and whole suites under `nice -n 19`. Open no windows.

## Review Focus

1. **An island.** A tone or a new class inside `data-theme="light"` on a dark page, inside `data-theme="system"`, or under `data-contrast="more"` must take the values of the nearest island, on screen and on paper. Pinned in Task 3: the cascade model reads the four toggles for every setting the role tests already walk, and a browser test reads a badge's computed colors in four islands.
2. **A utility beside a class.** `checkbox size-5`, `badge rounded-orb`, `select w-full`, `link no-underline` must win over the class, as `btn w-full` does. Pinned in Tasks 4 and 5 by browser tests on computed styles.
3. **Forced colors.** A checkbox, a radio and a toggle must fall back to the system's own control, a select must keep a caret, and a badge an edge. Pinned in Tasks 4 and 5 by tests on the compiled rules, and looked at in a picture taken with Chrome's `--force-high-contrast`.
4. **A class of the same name in an app.** The theme's `link`, `field`, `badge`, `select`, `toggle`, `choice` and the rest land on any element that already carries that name. Pinned in Task 1: a test reads every app's stylesheets and sources in this repository for a rule or a class of one of the new names, and Outside's site, which has four of them, takes the stylesheet without the components.
5. **A finger.** Two targets must not overlap in a stack, a small field must not make a phone zoom, and nothing may grow for a mouse. Pinned in Task 6 by a browser test that measures every control with and without touch.

---

### Task 1: The stylesheet without the components, and 0.8.0

**Files:**
- Create: `packages/ui/src/styles/base.css`
- Modify: `packages/ui/src/styles/index.css`, `packages/ui/scripts/lib/theme.ts`, `packages/ui/tests/compile.ts`, `packages/ui/tests/oklch.test.ts`, `packages/ui/tests/own-icons.test.ts`, `packages/ui/tests/icons.test.ts`, `packages/ui/tests/styles.test.ts`, `packages/ui/package.json`, `packages/ui/CHANGELOG.md`, `packages/ui/AGENTS.md` (section 1), `packages/ui/README.md`
- Modify: `apps/storage/scripts/brand.mjs`, `apps/storage/tests/map-colors.test.ts`, `apps/outside-site/src/styles/global.css`
- Test: `packages/ui/tests/styles.test.ts`, `packages/ui/tests/names.test.ts` (new), `apps/outside-site/tests/*` (its built stylesheet)

**Interfaces:**
- Produces `@bruhs/theme/styles/base.css`: everything `index.css` holds today except the import of `components.css`. `index.css` is then two lines, `@import "./base.css";` and `@import "./components.css";`, under its comment.
- Produces `compile(classes, { css?, files?, sheet?: "index" | "base" })` in `tests/compile.ts`. `sheet` defaults to `"index"`.
- `readTheme()` keeps its signature and reads `base.css`. The header lines `emitSwift` and `emitPaletteTs` write are not changed: they are part of two files that must stay the same.
- Produces `NEW_CLASSES: readonly string[]` in `tests/names.test.ts`: every class name this project adds, the next plan's included (`tabs`, `tab`, `table`, `table-hover`, `table-compact`, `breadcrumb`, `disclosure`, `disclosure-group`, `alert`, `alert-title`, `toast`, `toaster`, `progress`, `meter`, `skeleton`, `palette`, `palette-field`, `palette-list`, `palette-heading`, `palette-status`, `palette-keys`, `sheet`).

- [ ] **Step 1: Take the pictures everything is compared with.** Make this plan's workspace with `sdd-workspace`. Copy `capture-all.sh`, `capture.mjs`, `compare.mjs`, `t10-shots.sh`, `t10-compare.mjs`, `shot-section.mjs` and `shot-file.mjs` from `.superpowers/sdd/2026-11-25-own-icons/` into it. Build the site, `apps/www`, `apps/domains`, `apps/outside-site`, `apps/storage` and the disk map's page, and capture every page into `before/` and the apps into `before-apps/`. Note in the ledger how many pictures each holds.
- [ ] **Step 2: Write the failing tests.** In `styles.test.ts`: `compile("btn text-h1 bg-persimmon-500", { sheet: "base" })` holds `.text-h1` and `--color-persimmon-500` and holds no `.btn`, `.dialog` or `.prose`; the same with `sheet: "index"` holds `.btn`; `index.css` without its comments is exactly the two imports; `base.css` holds the `@theme` block and `@plugin "../lib/icons/plugin.mjs";` and no import of `components.css`. In `names.test.ts`: for each app folder under `apps/` except `design`, no `.css`, `.astro`, `.tsx` or `.ts` file under its source defines a rule whose selector starts with `.<name>` for a name in `NEW_CLASSES`, unless the app's stylesheet imports `base.css`; and `apps/outside-site/src/styles/global.css` imports `@bruhs/theme/styles/base.css`.
- [ ] **Step 3: Run them.** `cd packages/ui && node --test tests/styles.test.ts tests/names.test.ts`. Expected: FAIL, no `base.css`, and Outside's site named for `link`.
- [ ] **Step 4: Split the stylesheet.** Move the body of `index.css` to `base.css` with `git mv` and a new two-line `index.css`, so the history follows the body. Point `theme.ts`, the three theme tests, `brand.mjs` and `map-colors.test.ts` at `base.css`. Point Outside's site at `base.css`.
- [ ] **Step 5: Run the tests, then every reader.** `node --test 'tests/*.test.ts'` in the theme. `node scripts/tokens.mjs roles-css --check`, `json --check`, and Pith's Swift token check as `apps/storage/package.json` runs it. `pnpm --filter storage run test`. `node apps/storage/scripts/brand.mjs` must write nothing new (`git status` clean under `apps/storage`). Expected: PASS, and no generated file changed.
- [ ] **Step 6: Build Outside's site and compare.** Its stylesheet holds no `.btn{`. Its pages match `before/` pixel for pixel. Record both sizes of its stylesheet in the ledger.
- [ ] **Step 7: Version and words.** `package.json` to 0.8.0. A new `## 0.8.0` entry in the changelog with one line under Added (`styles/base.css`) and one under Changed (the tokens moved from `index.css` to `base.css`: read `@bruhs/theme/tokens.json`, or `base.css`, where a script read `index.css`). The guide's section 1 gains a short paragraph under Option A, headed "Tokens without the components". The readme's adoption lines follow.
- [ ] **Step 8: Commit** `feat(theme): a stylesheet without the components, for a site that shares only the tokens`.

### Task 2: Enter and leave

**Files:**
- Modify: `packages/ui/src/styles/base.css`, `packages/ui/src/styles/components.css` (the dialog reads `--motion-pop`), `packages/ui/src/styles/bundle.css`, `packages/ui/scripts/verify-bundle.mjs`, `packages/ui/scripts/lint.mjs`, `packages/ui/AGENTS.md` (section 7), `packages/ui/CHANGELOG.md`
- Modify: `apps/design/src/pages/motion.astro`, `apps/design/src/scripts/motion.ts`, `apps/design/src/site/pages.ts`, `apps/www/src/styles/global.css`, `apps/www/src/pages/index.astro`
- Test: `packages/ui/tests/styles.test.ts`, `packages/ui/tests/lint.test.ts`, `packages/ui/tests/guide.test.ts`, `apps/design/tests/built.test.mjs`, `apps/design/tests/browser/motion.test.mjs` (new)

**Interfaces:**
- Produces eight utilities, as `@utility` in `base.css`, each as `proto.css` writes it: `animation: bruhs-in var(--tw-duration, var(--duration-standard)) var(--tw-ease, var(--ease-entrance)) both` for an entrance, `bruhs-out … var(--duration-fast) … var(--ease-exit)` for a leaving, with `--motion-y` and `--motion-scale` set on the same rule and `animation: none` under `prefers-reduced-motion: reduce`.
- Produces `@keyframes bruhs-in` and `bruhs-out`, and `--motion-distance: 0.5rem` and `--motion-pop: 0.96` on `:root`.
- Produces the linter rule `animation`: it reports `animate-spin`, `animate-ping`, `animate-pulse`, `animate-bounce` and any `animate-[`, and its message names `spinner`, `skeleton` or a named pair.

- [ ] **Step 1: Write the failing tests.** `styles.test.ts`: each of the eight compiles to one rule with the animation above; `animate-rise-in` sets `--motion-y: var(--motion-distance)` and `animate-drop-in` its negative; `animate-pop-in` sets `--motion-scale: var(--motion-pop)`; every one holds `animation: none` inside a reduced-motion query; `.dialog` scales from `var(--motion-pop)`. `lint.test.ts`: `class="animate-pulse"` and `class="animate-[wiggle_1s]"` are reported under `animation`, and `class="animate-fade-in"` and a `@keyframes` in a stylesheet are not. `guide.test.ts`: section 7 has "### Enter and leave" naming all eight. `built.test.mjs`: the Motion page has a section `enter-and-leave` with four rows. `browser/motion.test.mjs`: an element given `animate-rise-in` runs `bruhs-in` for 250ms on `cubic-bezier(0, 0, 0, 1)`; with `duration-bloom` beside it, 600ms; with `animate-rise-out`, `bruhs-out` for 150ms; with reduced motion emulated (`Emulation.setEmulatedMedia`), it has no animation.
- [ ] **Step 2: Run them.** Expected: FAIL, no such utilities.
- [ ] **Step 3: Add the utilities, the keyframes and the two variables.** Safelist the eight in `bundle.css` and expect them in `verify-bundle.mjs`. Add the linter rule.
- [ ] **Step 4: The Motion page.** A section "Enter and leave" after Easings: one row for each pair, with both class names as copy buttons like the rows above it, a sample that plays in and then out on Play, and a line of what the pair is for, in the design's words. `pages.ts` lists the section and the page's line becomes "Durations, easing curves, and four ways to enter and leave". Play adds and swaps the classes, as `live.html` does.
- [ ] **Step 5: `apps/www`.** Delete `.animate-fade-in` and `@keyframes fadeIn` from its stylesheet. The page's element carries `animate-fade-in duration-bloom`. Its leave fade stays as it is until the next plan.
- [ ] **Step 6: The guide and the changelog.** Section 7 gains "Enter and leave" (the table of four pairs, how each takes `duration-*`, how leaving works for a native dialog and for an element an app removes with `data-leaving:animate-fade-out`, without naming the script yet) and its rule on reduced motion is rewritten: a named animation already stands still.
- [ ] **Step 7: Run the tests and both checks.** `pnpm --filter @bruhs/theme run check`, `pnpm --filter design run check`, `pnpm --filter www run check`. `apps/www`'s page matches `before/` once its fade has ended. Expected: PASS.
- [ ] **Step 8: Commit** `feat(theme): four named ways to enter and leave`.

### Task 3: Tones

**Files:**
- Modify: `packages/ui/src/lib/semantic.ts`, `packages/ui/scripts/lib/emit-roles-css.ts`, `packages/ui/scripts/lib/contrast.ts`, `packages/ui/scripts/lib/emit-tokens-json.ts`, `packages/ui/scripts/verify-tokens.mjs`, `packages/ui/src/styles/roles.css` and `packages/ui/src/lib/tokens.json` (both generated), `packages/ui/src/styles/bundle.css`, `packages/ui/scripts/verify-bundle.mjs`, `packages/ui/tests/cascade.ts`, `packages/ui/AGENTS.md` (section 3), `packages/ui/CHANGELOG.md`
- Modify: `apps/design/src/pages/roles.astro`, `apps/design/src/site/tokens.ts`, `apps/design/src/site/pages.ts`, `apps/design/src/site/search-index.ts`
- Test: `packages/ui/tests/roles.test.ts`, `packages/ui/tests/emit-roles-css.test.ts`, `packages/ui/tests/contrast.test.ts`, `packages/ui/tests/emit-swift.test.ts`, `packages/ui/tests/emit-tokens-json.test.ts`, `packages/ui/tests/styles.test.ts`, `apps/design/tests/tokens.test.mjs`, `apps/design/tests/built.test.mjs`, `apps/design/tests/browser/tones.test.mjs` (new)

**Interfaces:**
- Produces in `semantic.ts`: `TONE_FRUITS` (the seven, in the palette's order), `TONE_MEANINGS = { accent: "persimmon", normal: "pandan", warning: "durian", critical: "lychee" }`, `type Tone = { soft: Role; softText: Role; ink: Role }`, `tones: Record<(typeof TONE_FRUITS)[number], Tone>` written from the rule and its exceptions, and `TONE_FLOORS = { softText: 4.5, ink: 4.5, inkOnSoft: 3 }`. `semanticColors` is not touched.
- Produces four toggles in every appearance block of `roles.css`: `--appearance-dark`, `--appearance-light`, `--appearance-dark-more`, `--appearance-light-more`. The one that holds is `initial` and the other three are empty, so `var(--appearance-dark, A) var(--appearance-light, B) …` is the value for the appearance.
- Produces eleven utilities after the `@theme inline` block of `roles.css`: `@utility tone-<name> { --tone-soft; --tone-soft-text; --tone-ink; --tone-ring }`, each value written with the four toggles, and `--tone-ring: color-mix(in oklab, var(--tone-ink) var(--ring-20), transparent)`.
- Produces `runToneChecks(theme): ContrastResult` in `contrast.ts`, and `tones` in `tokens.json` as `{ "<fruit>": { "soft": { dark, light, darkHighContrast, lightHighContrast }, … } }` with `meanings` beside it.

- [ ] **Step 1: Write the failing tests.** `roles.test.ts`: `tones.persimmon` equals the accent roles part for part (`accentSoft`, `accentSoftText`, `accent`), and `tones.lychee` the danger and critical ones; the four exceptions are as the constraints say. `contrast.test.ts`: `runToneChecks` runs 7 fruits by 4 appearances by 5 surfaces by 3 pairs, 420, and all pass; with dragonfruit's dark ink put back to 400 it fails naming `surfaceFloating`. `emit-roles-css.test.ts`: for every setting and tree the role tests walk, exactly one toggle is `initial`, and it is the one for that setting, an island and paper included; `tone-pandan`'s ink resolves to pandan 400, 700, 300 and 800 through the model. `emit-swift.test.ts`: the output holds no "tone". `styles.test.ts`: `compile("tone-pandan")` holds `.tone-pandan` and no `.tone-lychee`; `compile("")` holds neither. `tones.test.mjs` in the browser: a `span` with `tone-pandan` and `color: var(--tone-ink)` in a dark page, a light island, a light island with `data-contrast="more"`, and a dark one with it, has the four computed colors.
- [ ] **Step 2: Run them.** Expected: FAIL, no `tones`.
- [ ] **Step 3: Write the tone table and the generator.** Regenerate `roles.css` and `tokens.json`. `verify-tokens.mjs` runs the tone checks and says how many passed. Safelist `tone-{lychee,persimmon,durian,pandan,blueberry,mangosteen,dragonfruit,accent,normal,warning,critical}` in `bundle.css` and expect them.
- [ ] **Step 4: The Roles page.** A section "Tones" after Status: a row for each fruit, showing its soft fill with its soft text on it and its ink beside it, each a copy button like the page's other rows, with the meaning named on the four that have one. Search finds `tone-pandan` as a class.
- [ ] **Step 5: The guide and the changelog.** Section 3 gains "### Tones": the four variables, the eleven classes, the rule that words on a soft fill take the soft text and marks the ink, and `bg-(--tone-soft) text-(--tone-soft-text)` for an app's own surface.
- [ ] **Step 6: Run the tests and the checks.** The theme's and the site's. Pith's Swift token check passes with its file unchanged. Record in the ledger how many bytes `roles.css` grew, before and after compression.
- [ ] **Step 7: Commit** `feat(theme): tones, a fruit as four colors that follow the appearance`.

### Task 4: Badge and link

**Files:**
- Modify: `packages/ui/src/styles/components.css`, `packages/ui/scripts/verify-bundle.mjs`, `packages/ui/scripts/lint.mjs`, `packages/ui/AGENTS.md` (sections 10.11 to 10.13, 15), `packages/ui/CHANGELOG.md`
- Create: `apps/design/src/pages/navigation.astro`
- Modify: `apps/design/src/pages/badges.astro`, `apps/design/src/site/pages.ts`, `apps/design/src/components/KitchenSink.astro`, `apps/design/package.json` (the lint no longer ignores `src/recipes`, once Task 5 has emptied it)
- Delete: `apps/design/src/recipes/badges.ts`
- Test: `packages/ui/tests/styles.test.ts`, `packages/ui/tests/lint.test.ts`, `packages/ui/tests/guide.test.ts`, `apps/design/tests/kitchen-sink.test.mjs`, `apps/design/tests/built.test.mjs`, `apps/design/tests/browser/classes.test.mjs` (new)

**Interfaces:**
- Consumes `--tone-soft`, `--tone-soft-text`, `--tone-ink`, `--tone-ring` from Task 3.
- Produces `.badge`, `.badge-outline`, `.link`, `.link-quiet` in `components.css` as `proto.css` writes them, with their forced-colors lines in the block that ends the file.
- Produces the linter rule `recipe`: it reports a class list that holds both `bg-<fruit>-500/15` and `inset-ring-<fruit>-400/20`, and names `badge tone-<fruit>`.
- The guide's 10.11 becomes "Badge", 10.12 "Link" and 10.13 "Field" (written in Task 5), so 10.14 and after keep their numbers.

- [ ] **Step 1: Write the failing tests.** `styles.test.ts`: `.badge` reads `var(--tone-soft, var(--role-fill))`, `var(--tone-soft-text, var(--role-text-secondary))` and a ring of `var(--tone-ring, …)`; `.badge-outline` has no fill and reads `var(--tone-ink, var(--role-text))`; `.link` reads `var(--tone-ink, var(--role-accent))` and underlines at 40% of its color; `.link-quiet` inherits its color; the forced-colors block outlines `.badge`. `lint.test.ts`: the old soft badge string is reported under `recipe` with `badge tone-pandan` in the message; `badge tone-pandan` is not; a `bg-pandan-500/15` alone is not. `guide.test.ts`: 10.11 is "Badge" and holds no "dark-only". `browser/classes.test.mjs`: on the Badges page a soft pandan badge's text is 4.5:1 or more on its own fill in the dark page and in a light island; `badge rounded-orb` has the orb's radius; `link no-underline` has no line; a badge with an icon first has 4px of padding on that side and 8px on the other. `built.test.mjs`: the Badges page has no note that a recipe is dark-only, and a Navigation page exists with a section `link`.
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Write the four classes and the linter rule.**
- [ ] **Step 4: The site.** `badges.astro` draws its three sections with the classes, in the page's own theme, with no dark island: soft in the neutral tone and the seven fruits, outline the same, and with icons using the four meanings. A new page `/navigation`, "Navigation", in Components after Badges, with the line "Links, and ways through a page" and one section, Link. `pages.ts` covers `component-patterns/badge` and `component-patterns/link`. The kitchen sink gains a row of badges and a line with both links. Delete `src/recipes/badges.ts`.
- [ ] **Step 5: The guide.** 10.11 Badge and 10.12 Link, with the design's markup. Section 15's first three rows now say a tone does this, and keep the opacity pattern for an app's own shape.
- [ ] **Step 6: Run the tests and both checks.** Expected: PASS. Look at the Badges page in dark and light at 1280 and 390 wide.
- [ ] **Step 7: Commit** `feat(theme): badge and link as classes, in any tone`.

### Task 5: Field, select, checkbox, radio and toggle

**Files:**
- Modify: `packages/ui/src/styles/components.css`, `packages/ui/scripts/verify-bundle.mjs`, `packages/ui/scripts/lint.mjs`, `packages/ui/AGENTS.md` (sections 10.2, 10.13 to 10.17), `packages/ui/CHANGELOG.md`
- Modify: `apps/design/src/pages/forms.astro`, `apps/design/src/site/pages.ts`, `apps/design/src/components/KitchenSink.astro`, `apps/design/src/components/Toolbar.astro` (its filter becomes `input input-sm`), `apps/design/package.json`, `apps/domains/src/components/search-input.tsx`
- Delete: `apps/design/src/recipes/forms.ts`, and the folder
- Test: `packages/ui/tests/styles.test.ts`, `packages/ui/tests/lint.test.ts`, `packages/ui/tests/guide.test.ts`, `apps/design/tests/kitchen-sink.test.mjs`, `apps/design/tests/built.test.mjs`, `apps/design/tests/browser/classes.test.mjs`

**Interfaces:**
- Produces `.field`, `.field-help`, `.field-error`, `.input-sm`, `.select`, `.select-sm`, `.checkbox`, `.radio`, `.toggle`, `.choice` as `proto.css` writes them, with two differences. The check and the select's caret are drawn with `@apply icon-check` and `@apply icon-caret-down` on the pseudo-element, where the prototype read a variable. The sizes under a coarse pointer are Task 6's.
- The `recipe` rule from Task 4 also reports a class list that holds `appearance-none` with `checked:bg-` or `has-checked:bg-`, and names `checkbox`, `radio` or `toggle`.

- [ ] **Step 1: Write the failing tests.** `styles.test.ts`: `.checkbox::before` holds a mask whose data names the `check` drawing's path; `.checkbox:indeterminate::before` holds a bar and not the check; `.toggle::before` is `var(--role-text-tertiary)` and, checked, `var(--role-on-accent-fill)`; `.select::after` holds the `caret-down` mask; `.select:has(> select:focus-visible)` carries the outline and the select inside has none; `.field > label:not([class])` and `.field > legend` take the label type; in the forced-colors block the three choice controls are `appearance: auto` with no pseudo-element, and `.select` is outlined. `lint.test.ts`: the old checkbox and toggle recipes are reported under `recipe`. `browser/classes.test.mjs`, on the Forms page: a checked checkbox's `::before` is opaque and an unchecked one's is not; pressing a `choice`'s words checks its control; a toggle's knob moves 16px when it is checked; `checkbox size-5` is 20px; `select w-full` fills its box; a `select` with focus by the keyboard shows the outline on its wrapper; an `aria-invalid` select's wrapper has the critical edge; a disabled one is at 0.6. `built.test.mjs`: the Forms page has sections `field`, `text-input`, `select`, `checkbox`, `radio`, `toggle`, `segmented-control`, `rules` and no dark-only note.
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Write the classes.** Keep the forced-colors block last in the file.
- [ ] **Step 4: The site.** `forms.astro` draws each section with the classes and the design's markup, in the page's own theme. Its Rules lose the line about sizing by the window's width. The kitchen sink gains a field with help, one with an error, a select, the three choice controls each on and off, and the two small sizes beside a small button. Delete the recipes and take `--ignore src/recipes` out of the site's `check`.
- [ ] **Step 5: `apps/domains`.** Its search field becomes a `field` with `field-help`, or `field-error` when it failed, keeping `aria-live`, its `sr-only` label and its size.
- [ ] **Step 6: The guide.** 10.13 Field. 10.14 to 10.17 rewritten on the classes, with `choice` in 10.15 and the small sizes in 10.2.
- [ ] **Step 7: Run the tests and three checks** (theme, design, domains). Take a picture of the Forms page with Chrome's `--force-high-contrast` and look at it. Expected: PASS, and system controls in that picture.
- [ ] **Step 8: Commit** `feat(theme): field, select, checkbox, radio and toggle as classes`.

### Task 6: Chosen rows, and sizes under a finger

**Files:**
- Modify: `packages/ui/src/styles/components.css`, `packages/ui/AGENTS.md` (sections 9, 10.1, 10.5, 13, 16), `packages/ui/CHANGELOG.md`
- Modify: every file under `apps/design/src` that sizes a theme class with `pointer-coarse:` (find them with `grep -rn "pointer-coarse:" apps/design/src`), `apps/design/src/scripts/dock.ts`
- Test: `packages/ui/tests/styles.test.ts`, `packages/ui/tests/guide.test.ts`, `apps/design/tests/browser/touch.test.mjs` (new), `apps/design/tests/browser/classes.test.mjs`

**Interfaces:**
- `.menu-item` takes `var(--role-selection)` when it carries `aria-selected="true"`, `aria-pressed="true"`, `aria-checked="true"`, `aria-current` other than `false`, or `data-selected`. `data-highlighted` and the pointer keep `var(--role-fill-hover)`. `.menu-item:disabled` is at 0.5 with no fill under the pointer.
- One `@media (pointer: coarse)` block, before the forced-colors block, as `proto.css` writes it for the classes that exist after Task 5: `btn`, `btn-icon`, `input`, `select`, the two small sizes, `menu-item`, `segmented-item`, `checkbox`, `radio`, `toggle`, `choice`.

- [ ] **Step 1: Write the failing tests.** `styles.test.ts`: the five ways of marking a chosen row all give the selection fill, and `data-highlighted` the hover fill; `.menu-item:disabled` is at 0.5; inside the coarse query `.btn::after` is `max(100%, 2.75rem)` tall, `.btn-icon::after` keeps `max(100%, 3rem)` both ways, `.input` and `.menu-item` have `min-height: 2.75rem`, `.input-sm` is 1rem, `.checkbox` is 1.25rem. `browser/touch.test.mjs`, on the Appearance page: with touch, every `.btn`, `.menu-item`, `.segmented-item`, `.input`, `.select`, `.checkbox`, `.radio`, `.toggle` and `.choice` in the first kitchen sink has a target at least 44px tall, measured as its own box or its `::after`; no two targets in one column overlap by more than 0px unless one holds the other; without touch, each is the height it is today (`.btn` 37px or under, `.menu-item` 33px, a checkbox 16px). `browser/classes.test.mjs`: on the Overlays page the menu's row with `data-highlighted` and a row given `aria-checked="true"` have different computed fills.
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Write the two changes.**
- [ ] **Step 4: Take the hand-written sizes off the site.** Remove a `pointer-coarse:min-h-11`, `pointer-coarse:min-w-11` or `pointer-coarse:h-11` from an element only where the theme's class on that element now does the same. Leave it on an element that carries no such class. `dock.ts` drops `min-h-11` from its rows.
- [ ] **Step 5: The guide.** Section 9 loses "Make choice controls larger on mobile" and says the theme sizes its own controls under a finger, with the table from the design. Section 10.5 says which states are the chosen row and which the highlighted one, and names `data-selected`. Sections 13 and 16 follow.
- [ ] **Step 6: Run the tests, the site's check, and compare.** Capture the site again and compare with `before/`: every difference is a new or rewritten section, a badge or a form control on the Forms, Badges, Roles, Motion, Navigation and Appearance pages, or the chosen row of the dock's menu. Capture Pith's disk map page and Outside's site: no difference at all. List what changed in the ledger.
- [ ] **Step 7: Commit** `feat(theme): the chosen row takes the selection tint, and controls size themselves under a finger`.

### Task 7: The whole of it, checked

**Files:**
- Modify: `packages/ui/CHANGELOG.md`, `packages/ui/README.md`, `docs/superpowers/specs/2026-11-26-motion-and-components-design.md` (a section "Changed in the build", for what this plan did otherwise)
- Test: every package's `check`

- [ ] **Step 1: Three engines.** Render the Forms and Badges pages in Chrome, Firefox and the system's WebKit, off screen, with the tools the type plan left (`engines-icons.sh` and its folder in `.superpowers/sdd/2026-11-25-own-icons/`). Look at checkbox, radio, toggle, select and badge in each. A control that does not draw as designed must fall back to the system's own. Fix or record.
- [ ] **Step 2: Every check, one at a time, under `nice`.** Theme, design, www, domains, ai, storage, outside-site, outside, api, and Pith's brand, Swift tokens and native lint. Expected: all PASS. A check that can't be run is named in the ledger with the reason.
- [ ] **Step 3: The changelog reads as one entry.** Added: the stylesheet without the components, the eight animations, the tones, the fourteen classes. Changed: where the tokens are, chosen rows, disabled rows, sizes under a finger, the recipes gone from the guide, the names that are now the theme's. Each line says what an app must do, if anything.
- [ ] **Step 4: Commit** `docs(theme): describe motion, tones and the recipe classes`.

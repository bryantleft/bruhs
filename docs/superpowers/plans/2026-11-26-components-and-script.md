# New Components and the Script Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Put the second third of project 4 into `@bruhs/theme` and the site: nine new components (tabs, table, breadcrumb, disclosure, alert, toast, progress and meter, skeleton, command palette), the sheet, the polish newer browsers add, and the one optional script.

**Architecture:** The components are plain classes in `packages/ui/src/styles/components.css`, written from `proto.css`, reading their state from native attributes and ARIA. The script is one plain JavaScript module, `packages/ui/src/script/index.mjs`, with its types beside it. It listens on `document`, keeps no state of its own, acts only on markup that asks for it, and does nothing on a server. `dist/bruhs.js` is that module as one file. The site loads the script once in its shell and gains a section for each class.

**Tech Stack:** Tailwind CSS 4.3.4, plain ES modules with a hand-written `.d.mts`, Node 26 (`node --test`), Astro 7 with its client router, headless Chrome through `apps/design/tests/browser/drive.mjs`.

**Spec:** `docs/superpowers/specs/2026-11-26-motion-and-components-design.md`. This plan covers its sections "New classes", "Polish that newer browsers add", "Without the script", "The script", and, of "The site", the pages Navigation, Tables, Feedback, Overlays and Script. The look of every class is `docs/superpowers/specs/2026-11-26-motion-and-components/proto.css`: a rule moves from there into the package as written, unless this plan says otherwise. The prototype of the script is the string `liveScript` in `build.mjs` beside it.

The third plan moves the site's playground and search, and the apps. One move comes early: `apps/www`'s timer becomes `leave()` in Task 6, so the script has an app that imports it through a bundler.

## Global Constraints

- Class names are the design's, exactly: `tabs`, `tab`, `table`, `table-hover`, `table-compact`, `breadcrumb`, `disclosure`, `disclosure-group`, `alert`, `alert-title`, `toast`, `toaster`, `progress`, `meter`, `skeleton`, `palette`, `palette-field`, `palette-list`, `palette-heading`, `palette-status`, `palette-keys`, `sheet`.
- Every color is a role or a tone. Every radius is a fruit. No drop shadow. No hex and no named color in `components.css`.
- An icon a class draws is `@apply icon-<name>` on a pseudo-element, with `color` set on it, as `checkbox` and `select` do. The icons are `caret-right`, `caret-up-down`, `arrow-up`, `arrow-down`.
- `table` is written for the element: every selector starts `table.table`. Tailwind has a utility of the same name, and `display: table` on a div must draw no table.
- A selector that asks whether a child is an icon is `:is([class^="icon-"], [class*=" icon-"])`, not `[class*="icon-"]`.
- An entrance fills `backwards` and a leaving `both`, as the named animations do. With `prefers-reduced-motion: reduce` nothing enters, leaves, slides or breathes. A progress with no value and a skeleton hold still.
- Browser floor: Safari 16.4, Chrome 111, Firefox 128. Anchor positioning, `interpolate-size`, `closedby` and `::details-content` only add polish, each behind `@supports` or a check in the script, and each fails soft.
- The script: no dependencies; no state outside the page's attributes; nothing happens on import where `document` is undefined; importing it twice registers once. `dist/bruhs.js`, as shipped and gzipped, is 6 KB at most.
- Each class a task adds goes, in that task, into the kitchen sink, `CLASS_PAGES` (so search lands on its section, which `search-index.test.mjs` holds), the guide, the changelog and the list `verify-bundle.mjs` expects in the compiled stylesheet.
- No app's element carries one of the new names today, apart from the site's `sheet`: every app was searched before this plan was written. `role="alert"` and `role="meter"` are roles, not classes.
- The forced-colors block stays last in `components.css` and the block for a coarse pointer just above it. Each new class with a ring gets an outline there, and each state told by fill a system color, as the theme's own tests ask.
- Pith's disk map must match the pictures in `.superpowers/sdd/2026-11-26-motion-tones-classes/before-pith/`, and Outside's site those in `before/`, pixel for pixel. `BruhsTokens.swift` and Outside's `palette.ts` stay byte for byte the same.
- The package stays 0.8.0, unpublished. No push and no publish.
- Interface copy follows `packages/ui/AGENTS.md` section 17. The guide, readme and changelog spell "color".
- Commits: Conventional Commits with the trailer `Assisted-by: Claude:claude-fable-5-2`, staged by explicit path. Never stage or edit `apps/storage/native/README.md`, `apps/storage/scanner/src/cleanup.rs`, `apps/storage/scanner/src/cleanup/`, `apps/storage/scanner/tests/mcp_tests.rs` or `apps/storage/tests/mcp-client.integration.ts`.
- Machine: put `<repo>/.superpowers/tools/node_modules/.bin` first in `PATH` for pnpm. Run builds and whole suites under `nice -n 19`. Open no windows. The picture tools and the before pictures are in `.superpowers/sdd/2026-11-26-motion-tones-classes/`.

## Review Focus

1. **The keyboard alone.** Tabs, a menu, the palette and a toast's action must all be reached and used with no pointer, focus must never be lost to the page's top, and Escape must close the one thing on top. Pinned in Tasks 6 and 7 by browser tests that send keys only.
2. **Markup that arrives later, and a page the router swaps.** The script listens on `document`, so a tab list added after load, and every page the site's router brings in, must work with no second start and no doubled listener. Pinned in Task 6: a test adds a tab list after load, and one moves to another page and back and counts the listeners on `document`.
3. **A framework that owns the state.** An app that re-renders `aria-selected` itself must not fight the script: what the script writes is what the app would write, and a second press changes nothing more. Pinned in Task 6: a test sets the attributes by hand after a press and reads no further change.
4. **Without the script, and on a server.** Every class must draw whole, tabs must show every panel that is not hidden, a `[popover]` menu must still open and close, and `import "@bruhs/theme/script"` in Node must do nothing and throw nothing. Pinned in Task 6 by a Node test of the import, and in Tasks 1 to 5 by browser tests that open their page with script off.
5. **Toasts under load.** A fourth toast waits, a toast under the pointer or holding focus stays, a hidden tab stops the clock, and `dismiss()` after it has left does nothing. Pinned in Task 7 with the clock sped up through `duration`.
6. **Size.** `dist/bruhs.js` at 6 KB gzipped at most, and a stylesheet on `base.css` no larger than before. Pinned in Task 6 by the bundle check and in Task 8 by Outside's stylesheet size.

---

### Task 1: Tabs, breadcrumb and disclosure

**Files:**
- Modify: `packages/ui/src/styles/components.css`, `packages/ui/scripts/verify-bundle.mjs`, `packages/ui/AGENTS.md`, `packages/ui/CHANGELOG.md`
- Modify: `apps/design/src/pages/navigation.astro`, `apps/design/src/site/pages.ts`, `apps/design/src/site/classes.ts`, `apps/design/src/components/KitchenSink.astro`
- Test: `packages/ui/tests/styles.test.ts`, `packages/ui/tests/guide.test.ts`, `apps/design/tests/built.test.mjs`, `apps/design/tests/search-index.test.mjs`, `apps/design/tests/browser/classes.test.mjs`, `apps/design/tests/browser/touch.test.mjs`

**Interfaces:**
- Produces `.tabs`, `.tab`, `.breadcrumb`, `.disclosure`, `.disclosure-group` as `proto.css` writes them (lines 437 to 495 and 580 to 672), with the carets by `@apply icon-caret-right`. In the block for a coarse pointer: `.tab`, `.disclosure > summary` and `.breadcrumb :is(a, button)` are 2.75rem tall at the least. In forced colors the tab's mark is `Highlight`.
- Produces the guide's sections `10.18 Tabs`, `10.19 Breadcrumb`, `10.20 Disclosure`. `Divided grid` moves to the end of section 10, and every reference to its number follows.
- The Navigation page's sections become Link, Tabs, Breadcrumb, Disclosure.

- [ ] **Step 1: Write the failing tests.** `styles.test.ts`: `.tab` chosen by `aria-selected="true"` or `aria-current` not "false" takes `var(--role-text)` and its `::after` a 2px border of `var(--role-accent-fill)`; a disabled tab is at 0.5; `.breadcrumb > li + li::before` holds the `caret-right` drawing and `.disclosure > summary::before` the same, turned 90 degrees when `[open]`; `.disclosure-group > .disclosure + .disclosure` has a hairline; the coarse block holds the three 2.75rem lines; the forced block names `Highlight` for the tab's mark. `guide.test.ts`: the three sections exist with `class="tabs"`, `role="tablist"`, `aria-controls`, `class="breadcrumb"`, `aria-current="page"`, `class="disclosure"` and `name=`. `built.test.mjs`: `/navigation` has sections `link`, `tabs`, `breadcrumb`, `disclosure`, and its demos hold tabs that swap panels and tabs that are links. `browser/classes.test.mjs`, on `/navigation`: with script off every tab panel that is not `hidden` shows; a breadcrumb's long name is cut at 240px; a closed disclosure hides its words and Enter on its summary opens it; two disclosures of one `name` leave one open; a tab list wider than its box scrolls sideways and the page does not. `browser/touch.test.mjs`: the kitchen sink's `.tab`, `.disclosure > summary` and `.breadcrumb a` are among the controls measured at 44px or more under a finger, and at their mouse heights without one.
- [ ] **Step 2: Run them.** Expected: FAIL, no such rules.
- [ ] **Step 3: Write the classes,** the coarse and forced lines, and the kitchen sink's rows.
- [ ] **Step 4: The site and the guide.** The Navigation page's three new sections with the design's markup. `CLASS_PAGES` and `pages.ts` follow.
- [ ] **Step 5: Run the theme's check and the site's check.** Expected: PASS.
- [ ] **Step 6: Commit** `feat(theme): tabs, breadcrumb and disclosure`.

### Task 2: Table

**Files:**
- Modify: `packages/ui/src/styles/components.css`, `packages/ui/scripts/verify-bundle.mjs`, `packages/ui/AGENTS.md`, `packages/ui/CHANGELOG.md`
- Create: `apps/design/src/pages/tables.astro`
- Modify: `apps/design/src/site/pages.ts`, `apps/design/src/site/classes.ts`, `apps/design/src/components/KitchenSink.astro`
- Test: `packages/ui/tests/styles.test.ts`, `packages/ui/tests/guide.test.ts`, `apps/design/tests/built.test.mjs`, `apps/design/tests/pages.test.mjs`, `apps/design/tests/browser/classes.test.mjs`, `apps/design/tests/browser/shell.test.mjs`

**Interfaces:**
- Produces `table.table`, `table.table-hover`, `table.table-compact` as `proto.css` writes `.table` (lines 496 to 578), each selector starting with the element. The arrows of a sorting heading by `@apply icon-caret-up-down`, `icon-arrow-up`, `icon-arrow-down`. Inside `prose`, a table that carries `table` keeps the class's look.
- A chosen row is `tr[aria-selected="true"]`, in the selection tint, with the forced-colors outline of the prototype. A badge inside a `table-hover` row or a chosen row takes the stronger of its colors, as it does in a `menu-item`.
- A new page `/tables`, "Tables", in Components after Navigation, with the line "Rows of data, sorted and chosen" and sections Table, Sorting, Choosing rows. Guide section `10.21 Table`.

- [ ] **Step 1: Write the failing tests.** `styles.test.ts`: every rule for the table starts `table.table`; a heading's `aria-sort="ascending"` draws `arrow-up` and `"descending"` `arrow-down`, and `"none"` the `caret-up-down` in the tertiary text; a chosen row takes `var(--role-selection)`; `table.table-hover tbody tr:hover:not([aria-selected="true"])` the hover fill, inside `(hover: hover)`; the rule for a badge in a row names the table's rows. `browser/classes.test.mjs`, on `/tables`: `<div class="table">` has none of the class's font size; a `table` inside `prose` has the class's cell padding and not prose's; a cell with `text-right` puts its heading's arrow before the words. `built.test.mjs`: the page's three sections, a heading with a button and `aria-sort`, and a scroll box that is a named region with `tabindex="0"`. `pages.test.mjs` and `shell.test.mjs`: 29 pages.
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Write the class, the page, the kitchen sink's table and the guide's section.** The Sorting demo sorts its three rows with a few lines of the page's own script, which sets `aria-sort` and reorders the rows, since sorting is the app's.
- [ ] **Step 4: Run both checks.** Expected: PASS.
- [ ] **Step 5: Commit** `feat(theme): a table class, with sorting marks and a chosen row`.

### Task 3: Alert, progress, meter and skeleton

**Files:**
- Modify: `packages/ui/src/styles/components.css`, `packages/ui/scripts/verify-bundle.mjs`, `packages/ui/scripts/lint.mjs`, `packages/ui/AGENTS.md`, `packages/ui/CHANGELOG.md`
- Modify: `apps/design/src/pages/feedback.astro`, `apps/design/src/site/pages.ts`, `apps/design/src/site/classes.ts`, `apps/design/src/components/KitchenSink.astro`
- Test: `packages/ui/tests/styles.test.ts`, `packages/ui/tests/lint.test.ts`, `packages/ui/tests/guide.test.ts`, `packages/ui/tests/contrast.test.ts`, `apps/design/tests/built.test.mjs`, `apps/design/tests/browser/classes.test.mjs`, `apps/design/tests/browser/motion.test.mjs`

**Interfaces:**
- Produces `.alert`, `.alert-title`, `.progress`, `.meter`, `.skeleton` as `proto.css` writes them (lines 674 to 713 and 775 to 857), and the keyframes `bruhs-breathe` and `bruhs-cross` at the end of `components.css`.
- An alert's link takes the alert's color. A neutral badge inside an alert of a tone needs `tone-none`, which the guide says.
- Guide sections `10.22 Alert`, `10.23 Progress and meter`, `10.24 Skeleton`. The Feedback page's sections become Alert, Progress and meter, Skeleton, Spinner, Empty state, Rules. Toast's section is Task 5's.
- The linter's message for `animate-pulse` names `skeleton`, which now exists.

- [ ] **Step 1: Write the failing tests.** `styles.test.ts`: `.alert` reads `var(--tone-soft, var(--role-fill))`, `var(--tone-soft-text, var(--role-text-secondary))` and the tone's ring; with an icon first it has two columns and everything after the icon sits in the second; the icon takes `var(--tone-ink, currentColor)`; `.progress, .meter` are 0.375rem tall on `var(--role-fill)` in `var(--tone-ink, var(--role-accent))`; a meter with `low`, `high` or `optimum` takes the three status roles; an indeterminate progress animates only inside `prefers-reduced-motion: no-preference`, and so does a skeleton. `contrast.test.ts`: the tone check already holds an alert's pairs (soft text on soft, ink on soft at 3:1): assert the alert reads exactly those four variables. `browser/classes.test.mjs`, on `/feedback`: an alert with an icon and a button puts the button under the words, at the words' left edge; a `progress` at 40 of 100 fills 40% of its track's width, read from a picture of the element; a meter at 983 of 995 with `high="900"` is drawn in the critical color; `skeleton h-3 w-2/3` is 12px tall. `browser/motion.test.mjs`: with reduced motion a skeleton and an indeterminate progress run no animation.
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Write the classes, the sections, the kitchen sink's rows and the guide.**
- [ ] **Step 4: Three engines.** Render a page of progress and meter in every state in Chrome, Firefox and the system's WebKit with the tools of the last plan, and look. A bar that does not draw as designed must fall back to the system's own. Fix or record.
- [ ] **Step 5: Run both checks.** Expected: PASS.
- [ ] **Step 6: Commit** `feat(theme): alert, progress, meter and skeleton`.

### Task 4: Sheet, and the polish newer browsers add

**Files:**
- Modify: `packages/ui/src/styles/components.css`, `packages/ui/scripts/verify-bundle.mjs`, `packages/ui/AGENTS.md`, `packages/ui/CHANGELOG.md`
- Modify: `apps/design/src/styles/global.css` (its `.sheet` rule goes), `apps/design/src/pages/overlays.astro`, `apps/design/src/site/pages.ts`, `apps/design/src/site/classes.ts`, `apps/design/src/components/KitchenSink.astro`
- Test: `packages/ui/tests/styles.test.ts`, `packages/ui/tests/names.test.ts`, `packages/ui/tests/guide.test.ts`, `apps/design/tests/built.test.mjs`, `apps/design/tests/browser/classes.test.mjs`, `apps/design/tests/browser/shell.test.mjs`

**Interfaces:**
- Produces `.sheet`: the site's rule as it is, with two additions. In forced colors it has a 1px `CanvasText` edge. Its `::backdrop` falls back to the scrim's own dark value where a backdrop inherits no variable, as `.dialog::backdrop` does.
- Produces, behind `@supports (anchor-scope: --bruhs-on)` and `prefers-reduced-motion: no-preference`, the mark of `tabs` and the raised part of `segmented` sliding to the chosen item, as `proto.css` writes them (lines 1079 to 1135). Behind `@supports (position-area: block-end)`, `.popover:popover-open` opens under its button and flips near an edge (lines 1137 to 1148). Behind `@supports (interpolate-size: allow-keywords)`, a disclosure eases open and shut (lines 1150 to 1167).
- Guide section `10.25 Sheet`, and a paragraph in 10.5 on where a popover menu opens. The Overlays page gains a Sheet section after Dialog.

- [ ] **Step 1: Write the failing tests.** `styles.test.ts`: `.sheet` has the site's declarations, each one; its backdrop holds a literal equal to the scrim role's dark value; the three polish blocks sit inside their `@supports` and, for the two that move, inside `no-preference`; without anchor support nothing of the sliding mark applies, which the test reads as every such rule being inside the query. `names.test.ts`: no app but `design` defines `.sheet`, and `design`'s stylesheet no longer does. `browser/classes.test.mjs`: on `/overlays`, the sheet demo's dialog opens at the foot of a 390px window, full width, and closes on Escape; on `/navigation`, in a browser with anchor positioning, the tab list's `::after` is under the chosen tab, measured by its computed `left` and `right`, and after another tab is chosen it rests under that one; the site's own phone sheet still opens from the dock.
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Move the sheet, write the polish, the section and the guide.**
- [ ] **Step 4: Run both checks, and picture the site's phone sheet before and after.** Expected: PASS, and the same picture.
- [ ] **Step 5: Commit** `feat(theme): the sheet, and marks that slide where a browser can anchor`.

### Task 5: Toast and the command palette, as classes

**Files:**
- Modify: `packages/ui/src/styles/components.css`, `packages/ui/src/styles/bundle.css`, `packages/ui/scripts/verify-bundle.mjs`, `packages/ui/AGENTS.md`, `packages/ui/CHANGELOG.md`
- Modify: `apps/design/src/pages/feedback.astro`, `apps/design/src/pages/overlays.astro`, `apps/design/src/site/pages.ts`, `apps/design/src/site/classes.ts`, `apps/design/src/components/KitchenSink.astro`
- Test: `packages/ui/tests/styles.test.ts`, `packages/ui/tests/guide.test.ts`, `apps/design/tests/built.test.mjs`, `apps/design/tests/browser/classes.test.mjs`

**Interfaces:**
- Produces `.toaster`, `.toast` as `proto.css` writes them (lines 715 to 773), with the entrance filling `backwards`. A toast with `data-leaving` plays its leaving. Produces `.palette`, `.palette-field`, `.palette-list`, `.palette-heading`, `.palette-status`, `.palette-keys` (lines 859 to 969), and `.palette-list .menu-item` 2.75rem tall under a coarse pointer.
- A toast written into a page shows and stays, and a palette given `open` shows as a static specimen. Both are what the page shows until Task 7 makes them live.
- The compiled bundle safelists `data-leaving:animate-{fade,rise,drop,pop}-out`.
- Guide sections `10.26 Toast` and `10.27 Command palette`. Section 10.5 keeps the menu and the listbox and points to 10.27. The Feedback page gains Toast after Alert, and the Overlays page Command palette after Tooltip.

- [ ] **Step 1: Write the failing tests.** `styles.test.ts`: `.toaster` is fixed at the bottom right at `var(--z-toast)`, across the bottom under 40rem, and takes no presses itself; `.toast` is a floating surface whose icon alone reads `var(--tone-ink, …)`; its entrance and its leaving sit inside `no-preference`; `.palette[open]` is a column no taller than the window less 8rem; `.palette-keys` shows only for a fine pointer; `.palette-list:empty` and `.palette-status:empty` are not shown. `browser/classes.test.mjs`: a toast of a critical tone has the floating surface's fill, not a tint, and an icon in lychee; a static palette's field is 52px tall and its rows 40px; on a 390px window a toaster spans the width less 2rem.
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Write the classes, the two static sections, the kitchen sink's rows and the guide.**
- [ ] **Step 4: Run both checks.** Expected: PASS.
- [ ] **Step 5: Commit** `feat(theme): toast and the command palette, as classes`.

### Task 6: The script: tabs, menus, where a popover opens, and what leaves

**Files:**
- Create: `packages/ui/src/script/index.mjs`, `packages/ui/src/script/index.d.mts`, `packages/ui/scripts/build-script.mjs`, `packages/ui/tests/script.test.ts`
- Modify: `packages/ui/package.json` (the export `./script`, `./dist/bruhs.js`, and `build`), `packages/ui/scripts/verify-bundle.mjs`, `packages/ui/tsconfig.json` if the types need it
- Modify: `apps/design/src/layouts/Shell.astro` (one import), `apps/design/src/scripts/demos.ts` (its `data-indeterminate` line goes), `apps/design/src/pages/overlays.astro` (the menu becomes one that opens), `apps/design/src/pages/navigation.astro`, `apps/www/src/pages/index.astro` (its timer becomes `leave()`)
- Create: `apps/design/tests/browser/script.test.mjs`

**Interfaces:**
- Produces `export function leave(element: Element): Promise<void>`: sets `data-leaving`, waits for every animation on the element to finish or be cancelled, and resolves. With nothing to play it resolves at once.
- Produces `export function toast(text: string, options?: ToastOptions): { dismiss(): void }` as a stub that Task 7 fills: in this task it exists, is typed, and on a server returns a handle that does nothing.
- On `document`, once however often the module is imported (guarded by a property on `document`): a press on `[role="tab"]` chooses it; Left, Right, Home and End in a tab list move and choose, skipping a disabled tab; Up, Down, Home, End and a letter in `[role="menu"]` or `[role="listbox"]` move focus among rows that are not disabled; a `[popover]` that opens puts focus on its checked or selected row, else its first; where the browser has no `position-area`, a popover opened by a `popovertarget` is placed 4px under that button, and above it where there is no room below; a press on the backdrop of `dialog[closedby="any"]` closes it where the browser does not; `input[data-indeterminate]` is partly chosen, now and when it arrives later.
- After a choice in a tab list it sets `aria-selected`, `tabindex` and, on each panel named by `aria-controls`, `hidden`, then fires `bruhs:select` on the list, bubbling, with `detail.item` the chosen tab.
- `dist/bruhs.js` is `src/script/index.mjs` byte for byte, written by `scripts/build-script.mjs`, which `build` runs. `verify-bundle.mjs` fails when they differ or when the file gzipped is over 6144 bytes, and says its size.

- [ ] **Step 1: Write the failing tests.** `script.test.ts` in Node: importing the module with no `document` throws nothing and adds no global; `leave` and `toast` are functions; `toast("x").dismiss()` does nothing there; `dist/bruhs.js` equals the source; the package exports `./script` and `./dist/bruhs.js`. `browser/script.test.mjs`, with keys only unless it says otherwise: on `/navigation`, Tab reaches the chosen tab, Right chooses the next and shows its panel and hides the first, End the last, a disabled tab is skipped, and `bruhs:select` fires once with the tab; a tab list added to the page after load works; setting the same attributes by hand after a press changes nothing more; on `/overlays`, Enter on the menu's button opens it with focus on its checked row, Down moves, a letter jumps to the row that starts with it, Escape closes it and focus is back on the button; with `position-area` unsupported (the test removes the rule's effect by a style that sets `position-area: none`) the menu's top is 4px under the button's bottom; a press outside a `dialog[closedby="any"]` closes it; a checkbox added later with `data-indeterminate` is partly chosen; after going to another page with the router and back, `document` has the same number of `keydown` listeners as before; `await leave(element)` on an element with `data-leaving:animate-fade-out` resolves after its animation and at once with reduced motion.
- [ ] **Step 2: Run them.** Expected: FAIL, no module.
- [ ] **Step 3: Write the module and its types.** One file, in sections. Every listener is on `document`. No element is remembered between events, apart from the button that last opened a popover, which is read when the popover's `toggle` arrives.
- [ ] **Step 4: The site.** Its shell imports the script. The Overlays page's menu is a `[popover]` with a button. `apps/www` awaits `leave()` where it kept a timer.
- [ ] **Step 5: Run the theme's check, the site's check and `apps/www`'s.** Expected: PASS, and the bundle check says the script's size.
- [ ] **Step 6: Commit** `feat(theme): a script for tabs, menus and what leaves`.

### Task 7: The script: toasts and the palette

**Files:**
- Modify: `packages/ui/src/script/index.mjs`, `packages/ui/src/script/index.d.mts`, `packages/ui/tests/script.test.ts`
- Modify: `apps/design/src/pages/feedback.astro`, `apps/design/src/pages/overlays.astro`, `apps/design/src/scripts/demos.ts`
- Test: `apps/design/tests/browser/script.test.mjs`

**Interfaces:**
- `toast(text, { tone?, icon?, action?: { label: string; run(): void }, duration? })`. `tone` is one of the eleven tone names. `icon` is an icon's class, such as `"icon-trash"`. It makes `<div class="toast tone-…" role="status">`, or `role="alert"` for the critical tone, with the icon, the words in a `p`, and the action as `btn btn-ghost btn-sm`. It stays 5000ms, or 10000ms with an action, or `duration`. At `duration: 0` it stays until dismissed and has a close button named "Dismiss". Three show at once and the rest wait in order. The clock stops while the pointer or focus is on it and while `document.hidden`. `dismiss()` plays its leaving, removes it and shows the next; called again, it does nothing.
- The toaster is the page's own `.toaster` if it has one, else a `<div class="toaster" role="region" aria-label="Notifications">` the script appends to `body` and makes again if a router takes it away.
- On `dialog.palette`: Command K or Control K opens or closes one with `data-hotkey="k"`; opening empties the field, shows every row and marks the first; with `data-filter`, typing hides each `[role="option"]` whose words and `data-keywords` lack a typed word, hides a `palette-heading` with no row left under it, and writes "Nothing matches" and the query, cut at 40 characters, into `palette-status` when none is left; Down and Up move the mark, which is `aria-selected="true"` on one row and `aria-activedescendant` on the field, and scroll it into view; the pointer moving over a row marks it; Enter presses the marked row; a press on a row closes the palette unless the row says `data-keep-open`. After the mark moves it fires `bruhs:select` on the `palette-list`.

- [ ] **Step 1: Write the failing tests.** `browser/script.test.mjs`, keys only for the palette and the toast's action: `toast("Saved")` shows a status in a region named "Notifications"; a critical one is an alert; a fourth waits until one leaves; a toast with `duration: 300` is gone after it and one under the pointer is not; with the page hidden (emulated) the clock stops; an action is reached with Tab from the page, Enter runs it and the toast leaves; `dismiss()` twice throws nothing; a toast made after the router changed the page shows. Command K opens the palette on `/overlays` with focus in its field; typing leaves only the rows that match and hides an empty group's heading; a query that matches nothing writes the status line; Down marks the next row and the field's `aria-activedescendant` names it; Enter presses it and the palette closes; Escape closes it and focus returns to where it was; a row with `data-keep-open` leaves it open.
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Write both parts.**
- [ ] **Step 4: The site.** The Feedback page's Toast section has four buttons that call `toast()`, through the page's own few lines. The Overlays page's palette opens from a button and from Command K, with eight rows in two groups.
- [ ] **Step 5: Run the checks.** Expected: PASS, with the script under its size.
- [ ] **Step 6: Commit** `feat(theme): toasts and the command palette's keys`.

### Task 8: The Script page, the guide's section, and the whole of it checked

**Files:**
- Create: `apps/design/src/pages/script.astro`
- Modify: `apps/design/src/site/pages.ts`, `packages/ui/AGENTS.md` (a section on the script, and "Without the script"), `packages/ui/README.md`, `packages/ui/CHANGELOG.md`, `docs/superpowers/specs/2026-11-26-motion-and-components-design.md` ("Changed in the build")
- Test: `packages/ui/tests/guide.test.ts`, `apps/design/tests/built.test.mjs`, `apps/design/tests/pages.test.mjs`, every package's `check`

**Interfaces:**
- A new page `/script`, "Script", in Start after Get started, with the line "One optional file for tabs, menus, the palette and toasts", and sections What it does, How to load it, The keys, Without it.
- The guide gains a section on the script after section 19, and "When in doubt" stays last. It holds the design's table of what the script does, the two functions, the event, and the table of what each piece does without it.

- [ ] **Step 1: Write the failing tests.** `guide.test.ts`: the section names `leave`, `toast`, `bruhs:select`, `data-hotkey`, `data-filter`, `data-keywords`, `data-keep-open`, `closedby="any"`, `data-indeterminate`, both ways of loading it and the 6 KB limit; the changelog's entry names every class of this plan and the script, in the order of the tasks, and the readme lists them. `built.test.mjs`: the page's four sections, and a table whose rows are the design's ten behaviors. `pages.test.mjs`: 30 pages.
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Write the page, the section, the readme and the changelog.**
- [ ] **Step 4: Three engines and forced colors.** Tabs, table, breadcrumb, disclosure, alert, toast and palette in Chrome, Firefox and the system's WebKit, on one page of every state; the same page with Chrome's `--force-high-contrast`. Look. Fix or record.
- [ ] **Step 5: Every check, one at a time, and the pictures.** Theme, design, www, domains, ai, storage, outside-site, outside, api, Pith's brand, Swift tokens and native lint. Pith's disk map in Chrome and in WebKit, and Outside's site: no difference from before. Outside's stylesheet is the size it was. Record Pith's stylesheet size.
- [ ] **Step 6: Commit** `docs(theme): describe the new components and the script`.

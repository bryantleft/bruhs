# The site's demos and search, and the apps on the classes: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Finish project 4: every demo on the site can be changed and prints the code that is on the screen, the site's search runs on the theme's palette and script, and each app is on the classes with its own copies gone.

**Architecture:** The site gains one pure function that colors HTML, used at build time and in the browser, and one small script that reads a demo's markup back from the page. A demo declares its controls as data. The search keeps its index, formats and rows, and hands the keys and the mark to the theme's script. The apps swap hand-written recipes and two libraries for the theme's classes and `toast()`.

**Tech Stack:** Astro 7 and TypeScript (`apps/design`), React 19 with React Router (`apps/ai`), TanStack Start (`apps/storage`, `apps/domains`), Tailwind CSS 4, `@bruhs/theme` 0.8.0 from the workspace, Node's test runner, headless Chrome through `apps/design/tests/browser/drive.mjs`.

**Spec:** `docs/superpowers/specs/2026-11-26-motion-and-components-design.md`. Its sections "The site", "Moving the apps", "What changes in what already ships" and "Done when" are this plan's. Its "Changed in the build" lists what the first two plans already changed.

## Global Constraints

- Nothing is pushed or published. Commits go to local `main`, staged by explicit path, Conventional Commits, with the trailer `Assisted-by: Claude:claude-fable-5-2`.
- The owner's uncommitted work is never staged, edited or reported on: `apps/storage/native/README.md`, `apps/storage/scanner/`, `apps/storage/tests/mcp-client.integration.ts`.
- Pith's disk map (`apps/storage/native-web`, and the components it shares from `apps/storage/src`: `path-row.tsx`, `largest-files.tsx`, `treemap-canvas.tsx`, `treemap-items.tsx`) keeps its markup. Its pictures match before, pixel for pixel, in Chrome and in the system's WebKit.
- Outside's site matches its pictures from before, and its stylesheet stays 80,802 bytes.
- Interface words follow `packages/ui/AGENTS.md` section 17: sentence case, no bullets or dashes in interface text. The guide, the readme and the changelog spell "color".
- A demo with script off shows as it does today: its markup, its code, and no control.
- A class or an icon a control switches to is written whole in the page's source, so Tailwind writes its rule.
- `dist/bruhs.js` stays at or under 6,144 bytes compressed. This plan adds nothing to the theme's script unless a task says so.
- Every control is 44px under a finger, by the theme's own rules where it carries a theme class.
- Machine: put `<repo>/.superpowers/tools/node_modules/.bin` first in `PATH`; run heavy work under `nice -n 19`; headless only.

## Review Focus

1. **A demo's code and what it draws must not part.** After any control, any press inside the demo, and any change the theme's script makes, the printed code is the demo's markup. Pinned in Task 2 by a browser test that reads every demo of every page at load, and by tests that press a tab and a control and read the code.
2. **With script off, or before it has run, nothing is lost.** Every demo shows its markup and its code, no control shows, and search's button is not offered. Pinned in Tasks 1 to 4 by tests that open pages with script off.
3. **The search by keyboard alone, as before.** Command K, typing, Down and Up, Enter to copy or open, Command Enter to open, Escape, and what it says to a screen reader. Pinned in Task 4 by the existing search tests, which must pass unchanged in what they ask, and new ones for the mark.
4. **An app that owns its state.** `apps/ai`'s palette is drawn by React while the theme's script moves the mark and closes it. Neither may fight the other, and the store that says whether it is open must follow the dialog. Pinned in Task 5 by a rendered test and, where the app can be run, a browser check.
5. **Text from a model or a file name reaching a toast.** `toast()` sets words as text. Pinned in the theme already; Task 5 passes strings only.
6. **A phone.** Controls of a demo wrap and stay 44px, and no page scrolls sideways for them. Pinned in Task 3 by the touch tests over every page.

---

### Task 1: The site colors a demo's code itself

**Files:**
- Create: `apps/design/src/site/color-html.ts`, `apps/design/tests/color-html.test.mjs`
- Modify: `apps/design/src/components/Demo.astro`
- Test: `apps/design/tests/built.test.mjs`

**Interfaces:**
- Produces: `colorHtml(code: string): string`. Pure, no imports, runs in Astro and in a browser. It returns `<pre class="shiki bruhs" style="background-color:var(--shiki-background);color:var(--shiki-foreground)"><code>…</code></pre>` with one `<span class="line">` to a line, joined by newlines. Colors are the variables the site's `highlight.css` already sets: a tag's name and a quoted value in `--shiki-token-string-expression`; an attribute's name, with the space before it, in `--shiki-token-function`; `=` in `--shiki-token-keyword`; a comment in `--shiki-token-comment`; everything else in `--shiki-foreground`. `<` is written `&#x3C;` and `&` is written `&#x26;`.
- `Demo.astro` prints its `code` with `colorHtml`. `script` stays on `highlight(script, "tsx")`.

- [ ] **Step 1: Write the failing tests.** `color-html.test.mjs`: the text of the result, with tags stripped and entities decoded, is the code, for a tag with attributes, a bare attribute, a void element written `<input … />`, a comment, text holding `&amp;`, and an empty line; each kind of token carries its variable; no character of the code can close the `pre` (`</code></pre>` inside a value is escaped). `built.test.mjs`: for every demo on every page, the printed code's colors are only the five variables above, and the existing test "a demo's code is its markup" still holds.
- [ ] **Step 2: Run them.** Expected: FAIL, no such module.
- [ ] **Step 3: Write `colorHtml`** as one pass over the string: text, comment, opening or closing tag, then inside a tag: name, attribute names, `=`, quoted values.
- [ ] **Step 4: Use it in `Demo.astro`.**
- [ ] **Step 5: Build, run the site's tests, and picture every page.** Expected: PASS. `round.sh` against the last round: no page differs in a demo's code. A difference in color or spacing is fixed in the function, not accepted.
- [ ] **Step 6: Commit** `feat(design): color a demo's code with the site's own function`.

### Task 2: A demo prints the code that is on the screen

**Files:**
- Create: `apps/design/src/scripts/demo.ts`, `apps/design/tests/browser/demo.test.mjs`
- Modify: `apps/design/src/components/Demo.astro`, `apps/design/src/layouts/Shell.astro`, any page whose demo does not read back as written

**Interfaces:**
- Consumes: `colorHtml` from Task 1.
- Produces: `readHtml(root: Element): string` in `demo.ts`: the markup inside `root` as the site writes it. A void element is `<name … />`. An attribute with an empty value is written bare. `&`, `<` and, in a value, `"` are escaped. Text and white space are as they are in the page.
- `Demo.astro` marks its code box `data-demo-code` and its copy button `data-demo-copy`. `demo.ts` watches each `[data-demo-preview]` and, when anything inside it changes, replaces what `data-demo-code` holds with `colorHtml(readHtml(preview))` and gives the copy button the same text. The fold "Show all N lines" says the new count.

- [ ] **Step 1: Write the failing tests.** `demo.test.mjs`: on every page, at load, every demo reads back as its printed code (white space squashed as the built test squashes it); on `/navigation`, Right on the first tab changes the printed code so that the second tab says `aria-selected="true"` and the first says `tabindex="-1"`, and Copy HTML then copies that; on `/forms`, checking a box does not change the code (a property is not markup); with script off the code is what was built.
- [ ] **Step 2: Run them.** Expected: FAIL, the code never changes.
- [ ] **Step 3: Write `demo.ts`** and load it from the shell.
- [ ] **Step 4: Make every demo read back as written.** Where a demo's authored string is not the canonical form, change the string. Where the reader is wrong, change the reader.
- [ ] **Step 5: Run the checks.** Expected: PASS.
- [ ] **Step 6: Commit** `feat(design): a demo's code is read back from the demo`.

### Task 3: Controls, the appearance a demo is drawn in, and Play

**Files:**
- Create: `apps/design/src/site/controls.ts`, `apps/design/tests/controls.test.mjs`
- Modify: `apps/design/src/components/Demo.astro`, `apps/design/src/scripts/demo.ts`, `apps/design/src/pages/{buttons,badges,forms,tables,feedback}.astro`
- Test: `apps/design/tests/browser/demo.test.mjs`, `apps/design/tests/browser/touch.test.mjs`, `apps/design/tests/built.test.mjs`

**Interfaces:**
- `Demo` takes `controls?: readonly Control[]` and `play?: string`.
- `type Control = { label: string; on: string } & ({ classes: readonly string[]; names?: readonly string[] } | { class: string } | { attribute: string; value?: string })`. `on` is a selector inside the demo. `classes` chooses one of several, `""` being none. `class` and `attribute` are on or off.
- The strip under the preview is `data-demo-controls data-needs-script`. One of several is a `segmented` control with `aria-pressed` items. On or off is a `choice` with a `toggle`. The appearance is the last part: a `segmented` of Dark and Light with the header's icons, and a button for increased contrast. It sets `data-theme` and `data-contrast` on the preview, which then paints the canvas. None of it is in the printed code.
- `play` is a selector: a Play button restarts the entering animation of what matches.
- Controls by demo: `buttons#tones` Size (`.btn`: none, `btn-sm`) and Disabled (`disabled`). `buttons#with-icons` Size. `badges#soft` and `badges#with-icons` Outline (`.badge`, `badge-outline`). `forms#text-input` first demo Size (`.input`: none, `input-sm`), Disabled, Invalid (`aria-invalid="true"`). `forms#select` Size (`.select`: none, `select-sm`). `forms#checkbox`, `forms#radio`, `forms#toggle` Disabled. `tables#table` first demo Hover (`table-hover`) and Compact (`table-compact`). `feedback#alert` first demo Tone (`.alert`: `tone-critical`, `tone-warning`, `tone-normal`, `tone-accent`, none). `feedback#toast` first demo Play (`.toast`). Every demo has the appearance.

- [ ] **Step 1: Write the failing tests.** `controls.test.mjs`: every control declared on a page names a selector that matches in its demo's code, and every class it switches to is a class of the theme's. `demo.test.mjs`: Size on `/buttons` puts `btn-sm` on every button, the code follows, and pressing it back takes it away; Disabled writes the bare attribute; the Tone control leaves exactly one tone on the alert; Light on a demo of a dark page paints the light canvas and leaves the code alone; Play runs the toasts' entering animation again and leaves no `style` in the code; with script off no strip shows. `touch.test.mjs`: the strips' controls are 44px on a phone and no page scrolls sideways.
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Write the strip, the script's part and the declarations.**
- [ ] **Step 4: Look.** Buttons, Forms and Feedback in dark, light, on a phone and in forced colors, with a control changed.
- [ ] **Step 5: Run the checks.** Expected: PASS.
- [ ] **Step 6: Commit** `feat(design): demos with controls, an appearance of their own and Play`.

### Task 4: The site's search on the palette and the script

**Files:**
- Modify: `apps/design/src/components/shell/SearchDialog.astro`, `apps/design/src/scripts/search.ts`, `apps/design/src/site/keys.ts`, `apps/design/src/scripts/keys.ts`, `apps/design/tests/keys.test.mjs`
- Test: `apps/design/tests/browser/shell.test.mjs`, `apps/design/tests/browser/icons.test.mjs`, `apps/design/tests/built.test.mjs`

**Interfaces:**
- The dialog is `dialog.dialog.palette[data-search-dialog][data-hotkey="k"]`, with `palette-field`, `palette-list#search-results[role="listbox"]`, `palette-heading` for a group with its count, `palette-status`, and `palette-keys`. It carries no `data-filter`: the site draws its rows.
- A row is `div.menu-item[role="option"][data-at]`. A row that copies carries `data-keep-open`, since it shows "Copied" for 650ms before the search closes itself.
- The theme's script owns Down, Up, Enter, Command K and Control K, the mark (`aria-selected`, `aria-activedescendant`) and closing on a press. `search.ts` keeps Command Enter and Control Enter, hears `bruhs:select` on the list to say what Enter does on the marked row, and does its opening work (fetch the index, empty the field, clear what it said) when the dialog's `toggle` says it opened.
- `actionFor` in `site/keys.ts` no longer answers Command K. `/` still opens search on a page with no filter.

- [ ] **Step 1: Write the failing tests.** `built.test.mjs`: the search dialog carries `palette` and `data-hotkey="k"`, and its parts are the palette's. `shell.test.mjs`: Command K opens it with focus in the field, and again closes it; Down marks the second row, the field names it, and the row says "Copy …" or "Open"; the pointer moving over a row marks it; Command Enter on a token opens its page. `keys.test.mjs`: Command K is no action of the site's own.
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Move the markup and the script.** The row's own class string in `search.ts` goes, with its `pointer-coarse:min-h-11`.
- [ ] **Step 4: Run every search test there was.** Expected: PASS, with no change to what any of them asks.
- [ ] **Step 5: Look.** Search open with results, with nothing found, on a phone, in light and in forced colors, beside pictures of it before.
- [ ] **Step 6: Commit** `feat(design): search on the theme's palette and script`.

### Task 5: `apps/ai` off `sonner` and `cmdk`

**Files:**
- Modify: `apps/ai/app/root.tsx`, `apps/ai/app/components/chat/messages.tsx`, `apps/ai/app/components/command-bar.tsx`, `apps/ai/app/components/settings.tsx`, `apps/ai/app/components/messages/message-error.tsx`, `apps/ai/app/components/messages/bruh-message.tsx`, `apps/ai/app/components/messages/user-message.tsx`, `apps/ai/app/routes/home.tsx`, `apps/ai/app/components/shortcut-legend.tsx`, `apps/ai/app/components/bruh.tsx`, `apps/ai/app/lib/utils.ts`, `apps/ai/package.json`, `pnpm-lock.yaml`
- Create: `apps/ai/tests/palette.test.mjs`

**Interfaces:**
- `root.tsx` imports `@bruhs/theme/script` once and mounts no `Toaster`.
- Copy: `toast("Message copied", { tone: "tone-normal", icon: "icon-check" })`. Delete: `toast("Message deleted", { icon: "icon-trash", action: { label: "Undo", run: () => setMessages(previous) } })`.
- The palette is a native `dialog.dialog.palette[data-hotkey="k"][data-filter]` named "Switch model", with a field, one `palette-heading` "Models", a `menu-item[role="option"]` for each model, `palette-status` and `palette-keys`. The current model's row is `aria-disabled="true"` and ends in the word "Current". A press on a row sets the model. The store's `commandBarOpen` follows the dialog's `toggle` event. The window's own key listener goes.
- "Remember keys on this device" is a `choice` with a `checkbox`. The key field is a `field`. The message error and its ring take `status-critical` roles. The first screen's fade is `animate-fade-in`. Motion of place or size takes `motion-safe:`.
- `sonner` and `cmdk` leave `package.json`, and no `@radix-ui` package is left in the app's tree.

- [ ] **Step 1: Write the failing tests.** `palette.test.mjs`, rendered as the app's other tests render: the palette's markup as above; no row is filtered by React; the current row can't be used and says "Current". A scan of the source and `package.json`: no `sonner`, no `cmdk`, no `Toaster`. The delete toast's call names `icon-trash` and an Undo that restores.
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Move the toasts, the palette, the checkbox, the field, the error and the motion.**
- [ ] **Step 4: Remove the two libraries** with `pnpm --filter ai remove sonner cmdk`.
- [ ] **Step 5: Run `pnpm check:ai` and build the app.** Expected: PASS. Then try to run it and drive the palette and a toast by keyboard in headless Chrome. If the app cannot be run here, say so in the ledger and the report.
- [ ] **Step 6: Commit** `refactor(ai): the theme's toasts and palette in place of sonner and cmdk`.

### Task 6: `apps/storage`'s web app, `apps/www` and `apps/domains`

**Files:**
- Modify: `apps/storage/src/routes/index.tsx`, `apps/storage/src/components/delete-dialog.tsx`, `apps/storage/src/components/type-breakdown.tsx`, `apps/storage/tests/icon-set.test.ts`, `apps/www/src/pages/index.astro`
- Create: `apps/storage/tests/web-classes.test.ts`
- Delete: `apps/domains/components.json`

**Interfaces:**
- The two banners are `alert tone-critical` with `role="alert"` and `alert tone-warning` with `role="status"`, each with its icon first. The `Banner` component goes. The dialog's error is `alert tone-critical`. The sidebar's hint is a neutral `alert` with its icon.
- The engine's label is `badge`. The trail is `nav` with `ol.breadcrumb`, its current place a button with `aria-current="page"`. The share bar is `<meter class="meter">` whose fill takes the kind's color. Up is `btn btn-ghost btn-icon` with its name.
- `apps/www`'s three links are `link` with `tone-durian`, `tone-blueberry` and `tone-pandan`.

- [ ] **Step 1: Write the failing tests.** `web-classes.test.ts`, rendered as `icon-set.test.ts` renders: each piece above by its class and role; no `lychee`, `durian` or `blueberry` shade is left in `index.tsx`, `delete-dialog.tsx` or `type-breakdown.tsx`; the files the disk map shares are byte for byte what they were at this task's start. `icon-set.test.ts`: the failed scan's banner is an alert with its icon first.
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Move the three apps.**
- [ ] **Step 4: Run `pnpm check:storage`, `check:www`, `check:domains`, and Pith's pictures in Chrome and WebKit.** Expected: PASS, the disk map the same.
- [ ] **Step 5: Look** at the web app's page with a failed scan, the warning, the trail three deep and the dialog's error, before and after.
- [ ] **Step 6: Commit** `refactor(storage): the web app on alert, badge, breadcrumb and meter`, and `refactor(www): links on the link class` with `chore(domains): drop a leftover components.json`.

### Task 7: The shifts pictured, what the site still owed, and the whole of it checked

**Files:**
- Create: `docs/superpowers/specs/2026-11-26-motion-and-components/shifts/` (a picture before and after for each row of the design's "What changes in what already ships", and `index.html` that sets them side by side)
- Modify: `apps/design/src/site/markdown.ts`, `apps/design/src/components/shell/KeysDialog.astro`, `packages/ui/CHANGELOG.md`, `docs/superpowers/specs/2026-11-26-motion-and-components-design.md`, `docs/superpowers/specs/2026-11-24-bruhs-complete-system-design.md`
- Test: `apps/design/tests/built.test.mjs`, every package's `check`

**Interfaces:**
- A code block in the guide's own pages has a button that copies it, as a `Snippet` has.
- The keys dialog's arrows are signs for the eye with their words for a screen reader, as the Script page's are.
- The design's "Changed in the build" gains "The third plan". The programme's paragraph for project 4 says it is built and what is left over.

- [ ] **Step 1: Write the failing tests.** `built.test.mjs`: every code block on a guide page has a copy button that holds its text; the keys dialog's arrows have their words.
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Write the two site items.**
- [ ] **Step 4: Picture each shift before and after.** Before comes from this project's first pictures (`.superpowers/sdd/2026-11-26-motion-tones-classes/before*`) or from the commit before the change, built in a worktree outside the repository. A shift that cannot be pictured here is named, with why.
- [ ] **Step 5: Every check, one at a time, and the pictures.** Theme, design, www, domains, ai, storage, outside-site, outside, api, Pith's brand, Swift tokens, native lint. Pith in Chrome and WebKit and Outside's site the same as before. Record the sizes.
- [ ] **Step 6: Write the records and commit** `docs: the third plan's record, and the shifts pictured`.

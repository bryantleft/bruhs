#!/usr/bin/env node
/**
 * build.mjs: writes this design's mockups beside it, drawn by the real theme.
 *
 * Tailwind compiles packages/ui for the classes each page names, with three things added: proto.css (the classes the
 * design proposes), the tone table from tones.mjs, and the masks of the theme's own icons that a class draws on a
 * pseudo-element. In the build the package's generator writes the last two.
 *
 *   components.html   every class, on dark and on light
 *   choices.html      the three looks that are Bryant's to pick
 *   touch.html        the same controls under a finger
 *   playground.html   a demo on the site, with its controls
 *   live.html         the parts that move, to press: self-contained, with its fonts inside it
 *
 *   node docs/superpowers/specs/2026-11-26-motion-and-components/build.mjs
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const UI = path.resolve(HERE, "../../../../packages/ui");
const { loadTables } = await import(path.join(UI, "src/lib/icons/load.mjs"));
const { dataUrl, drawingOf, svgOf } = await import(path.join(UI, "src/lib/icons/table.mjs"));

/* ---------------------------------------------------------------- what the generator will write */

const tables = loadTables();
const MASKS = ["check", "caret-down", "caret-right", "caret-up-down", "arrow-up", "arrow-down"];
const masksCss = `:root{${MASKS.map((name) => `--bruhs-mask-${name}:${dataUrl(svgOf(drawingOf(tables, name, 16)))}`).join(";")}}`;
const tonesCss = execFileSync(process.execPath, [path.join(HERE, "tones.mjs"), "--css"], { encoding: "utf8" });

/* ---------------------------------------------------------------- pieces of a page */

const island = (theme, inner, more = "") => `<div data-theme="${theme}" class="${`flex min-w-0 flex-col gap-5 rounded-lychee bg-canvas p-5 text-fg inset-ring inset-ring-hairline ${more}`.trim()}">${inner}</div>`;
/** A specimen on dark and on light, side by side. `inner` takes a suffix that keeps the two copies' ids apart. */
const pair = (inner, more = "") => `<div class="grid grid-cols-2 gap-3">${island("dark", inner("d"), more)}${island("light", inner("l"), more)}</div>`;
/** A specimen too wide for half the page: dark, then light, each at full width. */
const wide = (inner, more = "") => `<div class="flex flex-col gap-3">${island("dark", inner("d"), more)}${island("light", inner("l"), more)}</div>`;
const code = (text) => `<code class="code-inline">${text}</code>`;
const section = (id, title, words, inner) => `<section id="${id}" class="pt-10">
  <h2 class="mb-1.5 text-h3 text-fg">${title}</h2>
  <p class="mb-5 max-w-[66ch] text-body-sm text-pretty text-fg-secondary">${words}</p>
  ${inner}
</section>`;
const caption = (text) => `<p class="text-label-sm text-fg-tertiary">${text}</p>`;

const FRUITS = ["lychee", "persimmon", "durian", "pandan", "blueberry", "mangosteen", "dragonfruit"];
const title = (word) => word[0].toUpperCase() + word.slice(1);

/* ---------------------------------------------------------------- the classes, one specimen each */

const badges = () => `
  <div class="flex flex-col gap-2">${caption("Soft, in the neutral tone and the seven fruits")}
    <div class="flex flex-wrap gap-2"><span class="badge">Neutral</span>${FRUITS.map((fruit) => `<span class="badge tone-${fruit}">${title(fruit)}</span>`).join("")}</div>
  </div>
  <div class="flex flex-col gap-2">${caption("Outline")}
    <div class="flex flex-wrap gap-2"><span class="badge badge-outline">Neutral</span>${FRUITS.map((fruit) => `<span class="badge badge-outline tone-${fruit}">${title(fruit)}</span>`).join("")}</div>
  </div>
  <div class="flex flex-col gap-2">${caption("Named for what they mean, and with an icon")}
    <div class="flex flex-wrap gap-2">
      <span class="badge tone-normal"><span class="icon-pulse size-3.5"></span>Live</span>
      <span class="badge tone-warning"><span class="icon-warning size-3.5"></span>Review</span>
      <span class="badge tone-critical"><span class="icon-warning-circle size-3.5"></span>Failed</span>
      <span class="badge tone-accent">New</span>
      <span class="badge">v0.8.0</span>
      <span class="badge tabular-nums">1,284</span>
    </div>
  </div>`;

const links = () => `
  <p class="text-body-sm text-pretty text-fg-secondary">Bruhs draws 63 icons itself. The rest are <a href="#links" class="link">Phosphor's<span class="icon-arrow-up-right size-3.5"></span></a>, under the MIT license.</p>
  <p class="text-body-sm text-pretty text-fg-secondary">We only use your email to sign you in. Read the <a href="#links" class="link link-quiet">privacy note</a>.</p>
  <p class="flex flex-wrap gap-x-5 gap-y-1 text-body-sm"><a href="#links" class="link tone-durian">bruhs.dev</a><a href="#links" class="link tone-blueberry">bruhs.app</a><a href="#links" class="link tone-pandan">bruhs.ai</a></p>`;

const fields = (id) => `
  <div class="field">
    <label for="email-${id}">Email</label>
    <input id="email-${id}" name="email" type="email" placeholder="you@bruhs.dev" class="input" aria-describedby="email-help-${id}" />
    <p id="email-help-${id}" class="field-help">Only used to sign you in.</p>
  </div>
  <div class="field">
    <label for="handle-${id}">Handle</label>
    <input id="handle-${id}" name="handle" value="bruh" class="input" aria-invalid="true" aria-describedby="handle-error-${id}" />
    <p id="handle-error-${id}" class="field-error">That handle is taken. Choose another.</p>
  </div>
  <div class="field">
    <label for="accent-${id}">Accent</label>
    <span class="select"><select id="accent-${id}" name="accent"><option>Persimmon</option><option>Pandan</option><option>Blueberry</option></select></span>
  </div>
  <div class="flex flex-col gap-2">${caption("The small size, beside a small button")}
    <div class="flex items-center gap-2">
      <input name="filter" placeholder="Filter" aria-label="Filter" class="input input-sm min-w-0 flex-1" />
      <span class="select select-sm"><select name="sort" aria-label="Sort"><option>By size</option><option>By name</option></select></span>
      <button type="button" class="btn btn-soft btn-sm">Apply</button>
    </div>
  </div>`;

const choices = (id) => `
  <fieldset class="field">
    <legend>Tell me</legend>
    <label class="choice"><input type="checkbox" name="done-${id}" class="checkbox" checked /><span>When a scan finishes</span></label>
    <label class="choice"><input type="checkbox" name="full-${id}" class="checkbox" /><span>When the disk is nearly full<span class="field-help">Under 10% free.</span></span></label>
    <label class="choice"><input type="checkbox" name="some-${id}" class="checkbox" data-indeterminate /><span>Some of these folders</span></label>
    <label class="choice"><input type="checkbox" name="week-${id}" class="checkbox" checked disabled /><span>A summary each week</span></label>
  </fieldset>
  <fieldset class="field">
    <legend>Appearance</legend>
    <label class="choice"><input type="radio" name="look-${id}" class="radio" checked /><span>Dark</span></label>
    <label class="choice"><input type="radio" name="look-${id}" class="radio" /><span>Light</span></label>
    <label class="choice"><input type="radio" name="look-${id}" class="radio" disabled /><span>Follow the system</span></label>
  </fieldset>
  <div class="flex flex-col gap-2">
    <label class="choice"><input type="checkbox" role="switch" name="back-${id}" class="toggle" checked /><span>Scan in the background</span></label>
    <label class="choice"><input type="checkbox" role="switch" name="hidden-${id}" class="toggle" /><span>Show hidden files</span></label>
    <label class="choice"><input type="checkbox" role="switch" name="sync-${id}" class="toggle" disabled /><span>Sync between Macs</span></label>
  </div>`;

const tabs = (id) => `
  <div>
    <div class="tabs" role="tablist" aria-label="Scan">
      <button type="button" class="tab" role="tab" id="tab-size-${id}" aria-controls="panel-size-${id}" aria-selected="true">By size</button>
      <button type="button" class="tab" role="tab" id="tab-kind-${id}" aria-controls="panel-kind-${id}" aria-selected="false" tabindex="-1">By kind<span class="tabular-nums text-fg-tertiary">7</span></button>
      <button type="button" class="tab" role="tab" id="tab-files-${id}" aria-controls="panel-files-${id}" aria-selected="false" tabindex="-1"><span class="icon-file-text"></span>Largest files</button>
      <button type="button" class="tab" role="tab" aria-selected="false" tabindex="-1" disabled>History</button>
    </div>
    <div role="tabpanel" id="panel-size-${id}" aria-labelledby="tab-size-${id}" class="pt-4 text-body-sm text-pretty text-fg-secondary">Photos takes the most room: 214 GB of the 412 GB in use.</div>
  </div>
  <div class="flex flex-col gap-2">${caption("Tabs that are pages: links, with the page marked")}
    <nav aria-label="Settings" class="tabs">
      <a href="#tabs" class="tab" aria-current="page">General</a>
      <a href="#tabs" class="tab">Keys</a>
      <a href="#tabs" class="tab">Models</a>
    </nav>
  </div>`;

const FILES = [
  ["image", "Photos Library", "dragonfruit", "Images", "214.2 GB", false],
  ["code", "Xcode", "blueberry", "Apps", "38.7 GB", true],
  ["film-strip", "Final cut of the trip", "mangosteen", "Movies", "31.0 GB", false],
  ["archive", "node_modules", "pandan", "Code", "12.4 GB", false],
];
const table = () => `
  <table class="table table-hover">
    <thead>
      <tr>
        <th scope="col" aria-sort="none"><button type="button">Name</button></th>
        <th scope="col">Kind</th>
        <th scope="col" aria-sort="descending" class="text-right"><button type="button">Size</button></th>
      </tr>
    </thead>
    <tbody>${FILES.map(
      ([icon, name, fruit, kind, size, picked]) => `
      <tr${picked ? ' aria-selected="true"' : ""}>
        <td><span class="flex items-center gap-2"><span class="icon-${icon} text-fg-secondary"></span>${name}</span></td>
        <td><span class="badge tone-${fruit}">${kind}</span></td>
        <td class="text-right tabular-nums">${size}</td>
      </tr>`,
    ).join("")}
    </tbody>
    <tfoot><tr><td>4 items</td><td></td><td class="text-right tabular-nums">296.3 GB</td></tr></tfoot>
  </table>`;

const breadcrumb = () => `
  <nav aria-label="Breadcrumb">
    <ol role="list" class="breadcrumb">
      <li><a href="#breadcrumb">Macintosh HD</a></li>
      <li><a href="#breadcrumb">Users</a></li>
      <li><span aria-current="page">bryant</span></li>
    </ol>
  </nav>`;

const disclosure = (id) => `
  <div class="disclosure-group">
    <details class="disclosure" name="about-${id}" open>
      <summary>What counts as a cache?</summary>
      <p>Files an app can make again. Clearing them is safe.</p>
    </details>
    <details class="disclosure" name="about-${id}">
      <summary>Why is System Data so large?</summary>
      <p>It holds snapshots, logs and whatever no app claims.</p>
    </details>
    <details class="disclosure" name="about-${id}">
      <summary>Where do deleted files go?</summary>
      <p>To the Trash, until you empty it.</p>
    </details>
  </div>`;

const alerts = () => `
  <div class="alert" role="status">
    <span class="icon-info"></span>
    <div><p class="alert-title">Scans run in the background</p><p>You can close this window.</p></div>
  </div>
  <div class="alert tone-normal" role="status">
    <span class="icon-check"></span>
    <p>Moved 12 files to the Trash.</p>
  </div>
  <div class="alert tone-warning" role="status">
    <span class="icon-warning"></span>
    <div><p class="alert-title">The disk is nearly full</p><p>12 GB free of 995 GB.</p></div>
    <button type="button" class="btn btn-outline btn-sm">Review</button>
  </div>
  <div class="alert tone-critical" role="alert">
    <span class="icon-warning-circle"></span>
    <div><p class="alert-title">Couldn't move 3 files</p><p>They are in use. Close the apps that have them open and try again.</p></div>
    <button type="button" class="btn btn-soft-danger btn-sm">Try again</button>
  </div>`;

const toasts = () => `
  <div class="flex flex-col items-end gap-2">
    <div class="toast" role="status"><p>Message copied</p></div>
    <div class="toast" role="status"><span class="icon-trash"></span><p>Message deleted</p><button type="button" class="btn btn-ghost btn-sm">Undo</button></div>
    <div class="toast tone-normal" role="status"><span class="icon-check"></span><p>Saved to Macintosh HD</p></div>
    <div class="toast tone-critical" role="alert"><span class="icon-warning-circle"></span><p>Couldn't save the scan</p><button type="button" class="btn btn-ghost btn-sm">Try again</button></div>
  </div>`;

const progress = (id) => `
  <div class="field">
    <label for="scan-${id}" class="flex justify-between text-label text-fg">Scanning<span class="tabular-nums text-fg-secondary">40%</span></label>
    <progress id="scan-${id}" class="progress" value="40" max="100">40%</progress>
  </div>
  <div class="field">
    <label for="move-${id}">Moving to the Trash</label>
    <progress id="move-${id}" class="progress"></progress>
  </div>
  <div class="field">
    <label for="disk-a-${id}">Macintosh HD</label>
    <meter id="disk-a-${id}" class="meter" min="0" max="995" low="700" high="900" optimum="0" value="412">412 GB of 995 GB</meter>
    <p class="field-help tabular-nums">412 GB of 995 GB used</p>
  </div>
  <div class="field">
    <label for="disk-b-${id}">Backups</label>
    <meter id="disk-b-${id}" class="meter" min="0" max="995" low="700" high="900" optimum="0" value="820">820 GB of 995 GB</meter>
    <p class="field-help tabular-nums">Getting full: 820 GB of 995 GB used</p>
  </div>
  <div class="field">
    <label for="disk-c-${id}">Media</label>
    <meter id="disk-c-${id}" class="meter" min="0" max="995" low="700" high="900" optimum="0" value="983">983 GB of 995 GB</meter>
    <p class="field-help tabular-nums">Nearly full: 983 GB of 995 GB used</p>
  </div>
  <div class="flex flex-col gap-2">${caption("A skeleton, while a row loads")}
    <div class="flex items-center gap-3" aria-hidden="true">
      <div class="skeleton size-9 rounded-grape"></div>
      <div class="flex flex-1 flex-col gap-2"><div class="skeleton h-3 w-2/3"></div><div class="skeleton h-3 w-1/3"></div></div>
      <div class="skeleton h-3 w-12"></div>
    </div>
  </div>`;

/** A palette's rows. `hit` is how much of a name the typed letters matched. */
const option = (icon, name, hint, { hit = 0, picked = false, id = "" } = {}) =>
  `<div class="menu-item" role="option"${id ? ` id="${id}"` : ""} aria-selected="${picked}"><span class="icon-${icon} text-fg-secondary"></span><span class="min-w-0 truncate">${hit ? `<span class="text-accent">${name.slice(0, hit)}</span>${name.slice(hit)}` : name}</span><span class="ml-auto shrink-0 pl-3 text-label-sm text-fg-secondary">${hint}</span></div>`;
const palette = (id, more = "static m-0 w-full max-w-none transition-none") => `
  <dialog open class="dialog palette ${more}" aria-label="Commands">
    <div class="palette-field">
      <span class="icon-magnifying-glass"></span>
      <input type="text" role="combobox" aria-expanded="true" aria-controls="palette-list-${id}" aria-autocomplete="list" aria-label="Search commands" placeholder="Search commands" value="co" autocomplete="off" spellcheck="false" />
      <button type="button" class="btn btn-ghost btn-sm" aria-label="Close"><kbd class="kbd">Esc</kbd></button>
    </div>
    <div class="palette-list" id="palette-list-${id}" role="listbox" aria-label="Commands">
      <p class="palette-heading" role="presentation">Actions<span class="tabular-nums">3</span></p>
      ${option("copy", "Copy the last message", "⌘C", { hit: 2, picked: true })}
      ${option("code", "Copy as code", "⌘⇧C", { hit: 2 })}
      ${option("gear", "Connect a key", "Settings", { hit: 2 })}
      <p class="palette-heading" role="presentation">Models<span class="tabular-nums">1</span></p>
      ${option("pulse", "Coconut 4", "Current", { hit: 2 })}
    </div>
    <p class="palette-status" role="status"></p>
    <div class="palette-keys" aria-hidden="true">
      <span><span class="flex gap-0.5"><kbd class="kbd">↑</kbd><kbd class="kbd">↓</kbd></span>Move</span>
      <span><kbd class="kbd">Enter</kbd>Run</span>
      <span class="ml-auto"><kbd class="kbd">Esc</kbd>Close</span>
    </div>
  </dialog>`;

/** A menu as the theme draws it today, and as this design does: the chosen row in the selection tint. */
const menu = (today) => `
  <div class="popover static w-full${today ? " proto-today" : ""}" role="menu" aria-label="Model">
    <button type="button" class="menu-item" aria-pressed="true"><span class="icon-check"></span>Coconut 4<span class="ml-auto text-label-sm text-fg-secondary">Chosen</span></button>
    <button type="button" class="menu-item" aria-pressed="false" data-highlighted><span class="size-4"></span>Coconut 4 mini<span class="ml-auto text-label-sm text-fg-secondary">Pointer</span></button>
    <button type="button" class="menu-item" aria-pressed="false"><span class="size-4"></span>Jackfruit 2</button>
    <button type="button" class="menu-item" aria-pressed="false" disabled><span class="size-4"></span>Soursop<span class="ml-auto text-label-sm text-fg-secondary">Disabled</span></button>
  </div>`;
/** Today's rules, put back for the "Today" half of that picture alone. */
const todayCss = `.proto-today .menu-item[aria-pressed=true]{background-color:var(--role-fill-hover)}.proto-today .menu-item:disabled{opacity:1;cursor:pointer}`;

/* ---------------------------------------------------------------- components.html */

const componentsPage = `<main class="mx-auto w-[44.5rem] pb-16">
  <h1 class="pt-10 text-h1 text-fg">Components</h1>
  <p class="mt-3 max-w-[66ch] text-body text-pretty text-fg-secondary">Every class this design adds, drawn by the theme on dark and on light. Seven were long recipes of utilities until now, and nine are new.</p>
  ${section("badges", "Badge and tones", `${code("badge")}, with ${code("badge-outline")}. A tone class beside it picks the fruit: ${code("tone-pandan")}. Four more are named for what they mean: ${code("tone-accent")}, ${code("tone-normal")}, ${code("tone-warning")} and ${code("tone-critical")}.`, pair(badges))}
  ${section("links", "Link", `${code("link")} for a text link outside long text, and ${code("link-quiet")} for one in the color of the words around it. A tone gives it a fruit.`, pair(links))}
  ${section("fields", "Field, input and select", `${code("field")} sets a control under its label, with ${code("field-help")} or ${code("field-error")} below. ${code("select")} goes on a wrapper around a native select. ${code("input-sm")} and ${code("select-sm")} sit beside a small button.`, pair(fields))}
  ${section("choices", "Checkbox, radio and toggle", `One class on the native input: ${code("checkbox")}, ${code("radio")}, ${code("toggle")}. ${code("choice")} sets it beside its words. The check is the theme's own icon.`, pair(choices))}
  ${section("tabs", "Tabs", `${code("tabs")} on the list and ${code("tab")} on each one. The chosen tab is marked by ${code("aria-selected")}, or by ${code("aria-current")} when the tabs are pages. On a narrow screen the list scrolls sideways.`, wide(tabs))}
  ${section("table", "Table", `${code("table")} on a native table. ${code("table-hover")} lights the row under the pointer. A heading with ${code("aria-sort")} and a button draws the arrow itself. A row with ${code("aria-selected")} takes the selection tint.`, wide(table))}
  ${section("breadcrumb", "Breadcrumb and disclosure", `${code("breadcrumb")} on a list draws the carets between its items. ${code("disclosure")} on a native details element draws a caret that turns. Several in a ${code("disclosure-group")} sit on hairlines.`, pair((id) => breadcrumb() + disclosure(id)))}
  ${section("alerts", "Alert", `${code("alert")} is a message that stays on the page, with ${code("alert-title")} for its first line. Neutral unless a tone says what it is.`, pair(alerts))}
  ${section("toasts", "Toast", `${code("toast")} is a message that leaves by itself. It floats, so it stays a floating surface and only its icon takes the tone. The script makes them and stacks them in a ${code("toaster")}, at the bottom right.`, pair(toasts))}
  ${section("progress", "Progress, meter and skeleton", `${code("progress")} and ${code("meter")} on the native elements. A progress with no value has a part that crosses the track. A meter given its limits takes the status colors, and its words say the same. ${code("skeleton")} holds a place while something loads.`, pair(progress))}
  ${section("palette", "Command palette", `${code("palette")} beside ${code("dialog")}: the site's search, as classes any app can use. The rows are ${code("menu-item")}. The script filters them, moves through them with the arrow keys and runs the chosen one on Enter.`, wide(palette))}
  ${section(
    "rows",
    "A change to rows you already ship",
    `Today the chosen row of a menu and the row under the pointer look the same. Three apps wrote a tint for the chosen row by hand. The class now draws it. A disabled row now looks disabled when it is a native button too.`,
    `<div class="grid grid-cols-2 gap-3">${island("dark", caption("Today") + menu(true))}${island("dark", caption("With this design") + menu(false))}${island("light", caption("Today") + menu(true))}${island("light", caption("With this design") + menu(false))}</div>`,
  )}
</main>`;

/* ---------------------------------------------------------------- choices.html */

const choicesCss = `
/* The looks not picked, drawn only for this page. */
.alt-tabs{display:flex;gap:2px;padding:0 var(--radius-grape)}
.alt-tab{padding:calc(var(--spacing)*2) calc(var(--spacing)*3.5);border-radius:var(--radius-grape) var(--radius-grape) 0 0;color:var(--role-text-secondary);font-family:var(--font-argon),var(--font-fallback);font-size:.875rem;line-height:1.5;font-weight:500;white-space:nowrap}
.alt-tab[aria-selected=true]{background:var(--role-surface);color:var(--role-text);box-shadow:inset 0 1px 0 color-mix(in oklab,var(--role-ring) var(--ring-10),transparent),inset 1px 0 0 color-mix(in oklab,var(--role-ring) var(--ring-10),transparent),inset -1px 0 0 color-mix(in oklab,var(--role-ring) var(--ring-10),transparent)}
.alt-panel{margin-top:-1px;padding:calc(var(--spacing)*4);border-radius:var(--radius-lychee);background:var(--role-surface);box-shadow:inset 0 0 0 1px color-mix(in oklab,var(--role-ring) var(--ring-10),transparent)}
.alt-tabs:has(+.alt-panel) .alt-tab[aria-selected=true]{position:relative;z-index:1;box-shadow:inset 0 1px 0 color-mix(in oklab,var(--role-ring) var(--ring-10),transparent),inset 1px 0 0 color-mix(in oklab,var(--role-ring) var(--ring-10),transparent),inset -1px 0 0 color-mix(in oklab,var(--role-ring) var(--ring-10),transparent)}
.alt-alert{display:flex;align-items:flex-start;gap:calc(var(--spacing)*3);padding:calc(var(--spacing)*3) calc(var(--spacing)*4);border-radius:var(--radius-seed) var(--radius-lychee) var(--radius-lychee) var(--radius-seed);background:var(--role-fill);box-shadow:inset 2px 0 0 var(--tone-ink,var(--role-text-tertiary));color:var(--role-text-secondary);font-family:var(--font-neon),var(--font-fallback);font-size:.875rem;line-height:1.5}
.alt-alert>[class*=icon-]:first-child{margin-top:.15625rem;color:var(--tone-ink,var(--role-text-secondary))}
.alt-alert>div{flex:1;min-width:0}
.alt-alert .alert-title{color:var(--role-text)}
.alt-breadcrumb>li+li::before{width:auto;height:auto;background:none;mask:none;content:"/";color:var(--role-text-tertiary)}
`;
const tabsA = (id) => `<div><div class="tabs" role="tablist" aria-label="Scan">
  <button type="button" class="tab" role="tab" aria-selected="true">By size</button>
  <button type="button" class="tab" role="tab" aria-selected="false" tabindex="-1">By kind</button>
  <button type="button" class="tab" role="tab" aria-selected="false" tabindex="-1">Largest files</button>
</div><div role="tabpanel" aria-label="By size ${id}" class="pt-4 text-body-sm text-pretty text-fg-secondary">Photos takes the most room: 214 GB of the 412 GB in use.</div></div>`;
const tabsB = (id) => `<div><div class="alt-tabs" role="tablist" aria-label="Scan">
  <button type="button" class="alt-tab" role="tab" aria-selected="true">By size</button>
  <button type="button" class="alt-tab" role="tab" aria-selected="false" tabindex="-1">By kind</button>
  <button type="button" class="alt-tab" role="tab" aria-selected="false" tabindex="-1">Largest files</button>
</div><div role="tabpanel" aria-label="By size ${id}" class="alt-panel text-body-sm text-pretty text-fg-secondary">Photos takes the most room: 214 GB of the 412 GB in use.</div></div>`;
const alertA = () => `
  <div class="alert tone-warning" role="status"><span class="icon-warning"></span><div><p class="alert-title">The disk is nearly full</p><p>12 GB free of 995 GB.</p></div></div>
  <div class="alert tone-critical" role="alert"><span class="icon-warning-circle"></span><div><p class="alert-title">Couldn't move 3 files</p><p>They are in use.</p></div></div>`;
const alertB = () => `
  <div class="alt-alert tone-warning" role="status"><span class="icon-warning"></span><div><p class="alert-title">The disk is nearly full</p><p>12 GB free of 995 GB.</p></div></div>
  <div class="alt-alert tone-critical" role="alert"><span class="icon-warning-circle"></span><div><p class="alert-title">Couldn't move 3 files</p><p>They are in use.</p></div></div>`;
const crumbs = (more) => `<nav aria-label="Breadcrumb"><ol role="list" class="breadcrumb ${more}"><li><a href="#crumbs">Macintosh HD</a></li><li><a href="#crumbs">Users</a></li><li><span aria-current="page">bryant</span></li></ol></nav>`;
const option2 = (letter, name, why, inner) => `<div class="flex min-w-0 flex-col gap-2">
  <p class="flex items-baseline gap-2"><span class="text-label text-fg">${letter}. ${name}</span></p>
  <p class="mb-1 min-h-[5.25rem] text-body-sm text-pretty text-fg-secondary">${why}</p>
  ${island("dark", inner("d"), "gap-3 p-4")}${island("light", inner("l"), "gap-3 p-4")}
</div>`;
const choicesPage = `<main class="mx-auto w-[44.5rem] pb-16">
  <h1 class="pt-10 text-h1 text-fg">Three looks to pick</h1>
  <p class="mt-3 max-w-[66ch] text-body text-pretty text-fg-secondary">Everything else follows from what the theme already draws. These three could go either way, so each is shown both ways. A is my pick in each.</p>
  ${section("pick-tabs", "1. Tabs", "How the chosen tab is marked.", `<div class="grid grid-cols-2 gap-x-4">
    ${option2("A", "A line under it", "Quiet, and many tabs still fit a phone. The line is the accent, as the mark beside the page you are on is in the site's sidebar.", tabsA)}
    ${option2("B", "A folder tab", "The tab joins its panel, so it is clear what the tabs change. Heavier, and it wants a panel with an edge under it.", tabsB)}
  </div>`)}
  ${section("pick-alerts", "2. Alert", "How a warning or an error stands out from the page.", `<div class="grid grid-cols-2 gap-x-4">
    ${option2("A", "Tinted", "The whole message takes its tone, like a soft button or a badge. It is what Pith's web banner looks like today.", alertA)}
    ${option2("B", "A bar at its edge", "Quieter: the page's own gray with a line of the tone, like a quote in long text. Easier to miss.", alertB)}
  </div>`)}
  ${section("pick-crumbs", "3. Breadcrumb", "What sits between the places.", `<div class="grid grid-cols-2 gap-x-4">
    ${option2("A", "A caret", "The theme's own icon, as Pith's web app draws its trail today.", () => crumbs(""))}
    ${option2("B", "A slash", "Reads as a path, which suits type that is all monospace. But it is a character, and the guide keeps separator characters out of the interface.", () => crumbs("alt-breadcrumb"))}
  </div>`)}
</main>`;

/* ---------------------------------------------------------------- touch.html */

const touchInner = (id) => `
  <div class="flex flex-wrap items-center gap-3">
    <button type="button" class="btn btn-primary">Clear space</button>
    <button type="button" class="btn btn-soft btn-sm">Review</button>
    <button type="button" class="btn btn-ghost btn-icon" aria-label="Close"><span class="icon-x"></span></button>
  </div>
  <div class="field"><label for="t-email-${id}">Email</label><input id="t-email-${id}" class="input" placeholder="you@bruhs.dev" /></div>
  <div class="segmented self-start" role="group" aria-label="View">
    <button type="button" class="segmented-item" aria-pressed="true">Map</button>
    <button type="button" class="segmented-item" aria-pressed="false">List</button>
  </div>
  <div class="flex flex-col gap-1">
    <label class="choice"><input type="checkbox" class="checkbox" checked /><span>When a scan finishes</span></label>
    <label class="choice"><input type="radio" class="radio" name="t-look-${id}" checked /><span>Dark</span></label>
    <label class="choice"><input type="checkbox" role="switch" class="toggle" checked /><span>Scan in the background</span></label>
  </div>
  <div class="popover static w-full" role="menu" aria-label="File">
    <button type="button" class="menu-item" role="menuitem"><span class="icon-copy"></span>Copy link</button>
    <button type="button" class="menu-item" role="menuitem"><span class="icon-lock"></span>Lock</button>
    <button type="button" class="menu-item menu-item-danger" role="menuitem"><span class="icon-trash"></span>Move to Trash</button>
  </div>
  <div class="tabs" role="tablist" aria-label="Scan">
    <button type="button" class="tab" role="tab" aria-selected="true">By size</button>
    <button type="button" class="tab" role="tab" aria-selected="false" tabindex="-1">By kind</button>
  </div>`;
const touchPage = `<main class="w-[22.25rem]"><section id="touch" class="p-2">${island("dark", touchInner("t"), "gap-4 p-4")}</section></main>`;

/* ---------------------------------------------------------------- playground.html */

const DEMO = `<button type="button" class="btn btn-soft pl-2">
  <span class="icon-magnifying-glass"></span>
  Search
</button>`;
/** The demo's own markup, colored as the site colors code. One small function does it at build time and in the browser. */
const colored = (html) =>
  html
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/(&lt;\/?)([\w-]+)|([\w-]+)(=)("[^"]*")|(\/?>)/g, (whole, open, tag, name, equals, value, close) => {
      if (open) return `<span class="text-fg-tertiary">${open}</span><span class="text-fg-secondary">${tag}</span>`;
      if (name) return `<span class="text-fg">${name}</span><span class="text-fg-tertiary">${equals}</span><span class="text-accent">${value}</span>`;
      return `<span class="text-fg-tertiary">${close}</span>`;
    });
const knob = (label, items, on) => `<div class="flex items-center gap-2"><span class="text-label-sm text-fg-secondary">${label}</span><div class="segmented gap-0.5 p-0.5" role="group" aria-label="${label}">${items.map((item) => `<button type="button" class="segmented-item px-2.5 py-1 text-button-sm" aria-pressed="${item === on}">${item}</button>`).join("")}</div></div>`;
const playgroundBlock = (theme) => `<div data-theme="${theme}" class="rounded-lychee bg-canvas p-4 text-fg inset-ring inset-ring-hairline">
  <div class="surface-panel overflow-hidden">
    <div class="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-hairline px-4 py-2.5">
      ${knob("Tone", ["Primary", "Soft", "Outline", "Ghost"], "Soft")}
      <label class="choice items-center text-label-sm text-fg-secondary"><input type="checkbox" role="switch" class="toggle" /><span>Small</span></label>
      <label class="choice items-center text-label-sm text-fg-secondary"><input type="checkbox" role="switch" class="toggle" checked /><span>Icon</span></label>
      <label class="choice items-center text-label-sm text-fg-secondary"><input type="checkbox" role="switch" class="toggle" /><span>Disabled</span></label>
    </div>
    <div class="relative">
      <div data-theme="${theme}" class="flex min-h-32 items-center justify-center bg-canvas p-6 text-fg">${DEMO}</div>
      <div class="absolute top-2.5 right-2.5 segmented gap-0.5 p-0.5" role="group" aria-label="Appearance of this demo">
        <button type="button" class="segmented-item px-2 py-1" aria-pressed="${theme === "dark"}" aria-label="Dark"><span class="icon-moon"></span></button>
        <button type="button" class="segmented-item px-2 py-1" aria-pressed="${theme === "light"}" aria-label="Light"><span class="icon-sun"></span></button>
        <button type="button" class="segmented-item px-2 py-1" aria-pressed="false" aria-label="Increased contrast"><span class="icon-circle-half"></span></button>
      </div>
    </div>
    <div class="border-t border-hairline">
      <div class="flex items-center justify-between py-1 pr-2 pl-4">
        <span class="text-eyebrow text-fg-tertiary">HTML</span>
        <button type="button" class="btn btn-ghost btn-sm"><span class="icon-copy"></span>Copy HTML</button>
      </div>
      <pre class="overflow-x-auto px-4 pb-4 text-code-sm text-fg"><code>${colored(DEMO)}</code></pre>
    </div>
  </div>
</div>`;
const playgroundPage = `<main class="mx-auto w-[44.5rem] pb-10">
  <section id="playground" class="pt-6">
    <h2 class="mb-1.5 text-h3 text-fg">A demo you can change</h2>
    <p class="mb-5 max-w-[66ch] text-body-sm text-pretty text-fg-secondary">Each demo on the site gains the controls its class has, and a switch for the appearance it is drawn in. The code under it is read back from the demo itself, so it always says what is on the screen.</p>
    <div class="flex flex-col gap-3">${playgroundBlock("dark")}${playgroundBlock("light")}</div>
  </section>
</main>`;

/* ---------------------------------------------------------------- live.html */

const motionCard = (name, enters, words) => `<div class="flex min-w-0 flex-col gap-3">
  <div class="surface-well grid h-28 place-items-center overflow-hidden">
    <div data-motion-box="${name}" class="surface-floating grid h-12 w-28 place-items-center text-label text-fg">${name}</div>
  </div>
  <p class="min-h-10 text-body-sm text-pretty text-fg-secondary">${words}</p>
  <p class="flex flex-col gap-1"><code class="code-inline self-start">animate-${name}-in</code><code class="code-inline self-start">animate-${name}-out</code></p>
  <button type="button" data-motion-play="${name}" class="btn btn-outline btn-sm self-start pl-2"><span class="icon-play"></span>Play</button>
</div>`;
const stage = (inner, more = "") => `<div class="${`surface-well relative overflow-hidden ${more}`.trim()}">${inner}</div>`;
const livePage = `<main class="flex flex-col gap-10 bg-canvas p-4 pb-8 text-fg" style="border-radius:var(--radius,0.875rem)">
  <header class="flex flex-wrap items-center gap-x-5 gap-y-3">
    <p class="mr-auto text-label text-fg">The parts that move. Press them.</p>
    <div class="segmented gap-0.5 p-0.5" role="group" aria-label="Theme">
      <button type="button" class="segmented-item px-2.5 py-1 text-button-sm" data-set-theme="dark" aria-pressed="true"><span class="icon-moon"></span>Dark</button>
      <button type="button" class="segmented-item px-2.5 py-1 text-button-sm" data-set-theme="light" aria-pressed="false"><span class="icon-sun"></span>Light</button>
    </div>
    <label class="choice items-center text-label-sm text-fg-secondary"><input type="checkbox" role="switch" class="toggle" data-reduce /><span>Reduce motion</span></label>
  </header>

  <section class="flex flex-col gap-4">
    <div>
      <h2 class="text-h4 text-fg">Enter and leave</h2>
      <p class="mt-1 max-w-[66ch] text-body-sm text-pretty text-fg-secondary">Four named pairs. Leaving is entering in reverse, and sooner: 250ms in, 150ms out. With reduced motion none of them runs.</p>
    </div>
    <div class="grid grid-cols-4 gap-3">
      ${motionCard("fade", true, "Something that appears in place: a tooltip, a page.")}
      ${motionCard("rise", true, "Something that comes up from below: a toast.")}
      ${motionCard("drop", true, "Something that opens under its button: a menu.")}
      ${motionCard("pop", true, "Something that opens over the page: a dialog.")}
    </div>
  </section>

  <section class="flex flex-col gap-4">
    <div>
      <h2 class="text-h4 text-fg">Toasts</h2>
      <p class="mt-1 max-w-[66ch] text-body-sm text-pretty text-fg-secondary">One call makes a toast. Three show at once and the rest wait their turn. A toast stays while the pointer or the keyboard is on it.</p>
    </div>
    ${stage(
      `<div class="flex flex-wrap gap-2 p-4">
        <button type="button" class="btn btn-outline btn-sm" data-toast="plain">Copy a message</button>
        <button type="button" class="btn btn-outline btn-sm" data-toast="undo">Delete a message</button>
        <button type="button" class="btn btn-outline btn-sm" data-toast="saved">Save</button>
        <button type="button" class="btn btn-outline btn-sm" data-toast="failed">Fail to save</button>
      </div>
      <p data-undo-note class="px-4 text-body-sm text-fg-tertiary"></p>
      <div class="toaster absolute" data-toaster role="region" aria-label="Notifications" aria-live="polite"></div>`,
      "h-64",
    )}
  </section>

  <section class="flex flex-col gap-4">
    <div>
      <h2 class="text-h4 text-fg">Tabs, a segmented control and a menu</h2>
      <p class="mt-1 max-w-[66ch] text-body-sm text-pretty text-fg-secondary">Press a tab, or put focus on one and use the arrow keys. In a browser that can, the mark slides to the tab you choose. In one that can't, it moves at once. The menu opens under its button and takes the arrow keys too.</p>
    </div>
    <div class="surface-panel flex flex-col gap-5 p-5">
      <div>
        <div class="tabs" role="tablist" aria-label="Scan">
          <button type="button" class="tab" role="tab" id="live-tab-1" aria-controls="live-panel-1" aria-selected="true">By size</button>
          <button type="button" class="tab" role="tab" id="live-tab-2" aria-controls="live-panel-2" aria-selected="false" tabindex="-1">By kind<span class="tabular-nums text-fg-tertiary">7</span></button>
          <button type="button" class="tab" role="tab" id="live-tab-3" aria-controls="live-panel-3" aria-selected="false" tabindex="-1"><span class="icon-file-text"></span>Largest files</button>
          <button type="button" class="tab" role="tab" id="live-tab-4" aria-controls="live-panel-4" aria-selected="false" tabindex="-1">History</button>
        </div>
        <div role="tabpanel" id="live-panel-1" aria-labelledby="live-tab-1" tabindex="0" class="pt-4 text-body-sm text-pretty text-fg-secondary">Photos takes the most room: 214 GB of the 412 GB in use.</div>
        <div role="tabpanel" id="live-panel-2" aria-labelledby="live-tab-2" tabindex="0" hidden class="pt-4 text-body-sm text-pretty text-fg-secondary">Seven kinds of file. Images lead, then apps and movies.</div>
        <div role="tabpanel" id="live-panel-3" aria-labelledby="live-tab-3" tabindex="0" hidden class="pt-4 text-body-sm text-pretty text-fg-secondary">Photos Library is the largest single item, at 214.2 GB.</div>
        <div role="tabpanel" id="live-panel-4" aria-labelledby="live-tab-4" tabindex="0" hidden class="pt-4 text-body-sm text-pretty text-fg-secondary">Four scans this month. The disk grew by 9 GB.</div>
      </div>
      <div class="flex flex-wrap items-center gap-4">
        <div class="segmented" role="group" aria-label="View" data-segmented>
          <button type="button" class="segmented-item" aria-pressed="true">Map</button>
          <button type="button" class="segmented-item" aria-pressed="false">List</button>
          <button type="button" class="segmented-item" aria-pressed="false">Columns</button>
        </div>
        <button type="button" class="btn btn-outline pr-2" popovertarget="live-menu"><span data-menu-label>Sort by size</span><span class="icon-caret-down"></span></button>
        <div id="live-menu" popover class="popover w-52" role="menu" aria-label="Sort by">
          <button type="button" class="menu-item" role="menuitemradio" aria-checked="true">Size</button>
          <button type="button" class="menu-item" role="menuitemradio" aria-checked="false">Name</button>
          <button type="button" class="menu-item" role="menuitemradio" aria-checked="false">Kind</button>
          <button type="button" class="menu-item" role="menuitemradio" aria-checked="false">Date changed</button>
        </div>
        <label class="choice items-center"><input type="checkbox" class="checkbox" checked /><span>Show sizes</span></label>
        <label class="choice items-center"><input type="checkbox" role="switch" class="toggle" checked /><span>Scan in the background</span></label>
      </div>
    </div>
  </section>

  <section class="flex flex-col gap-4">
    <div>
      <h2 class="text-h4 text-fg">Command palette</h2>
      <p class="mt-1 max-w-[66ch] text-body-sm text-pretty text-fg-secondary">Open it, type, move with the arrow keys and press Enter. It pops in, as a dialog does. In an app it is a dialog over the page. Here it opens inside this box.</p>
    </div>
    ${stage(
      `<div class="flex items-center gap-3 p-4">
        <button type="button" class="btn btn-outline pl-2" data-palette-open><span class="icon-magnifying-glass"></span>Commands<kbd class="kbd ml-1">⌘</kbd><kbd class="kbd">K</kbd></button>
        <p data-palette-note class="text-body-sm text-fg-secondary"></p>
      </div>
      <div data-palette-scrim hidden class="absolute inset-0 bg-scrim"></div>
      <dialog data-palette class="dialog palette absolute inset-x-0 top-4 mt-0 max-h-[21rem]" aria-label="Commands">
        <div class="palette-field">
          <span class="icon-magnifying-glass"></span>
          <input type="text" role="combobox" aria-expanded="true" aria-controls="live-commands" aria-autocomplete="list" aria-label="Search commands" placeholder="Search commands" autocomplete="off" spellcheck="false" />
          <button type="button" class="btn btn-ghost btn-sm" data-palette-close aria-label="Close"><kbd class="kbd">Esc</kbd></button>
        </div>
        <div class="palette-list" id="live-commands" role="listbox" aria-label="Commands">
          <p class="palette-heading" role="presentation">Actions</p>
          ${option("copy", "Copy the last message", "⌘C", { id: "cmd-1" })}
          ${option("code", "Copy as code", "⌘⇧C", { id: "cmd-2" })}
          ${option("trash", "Delete the last message", "D", { id: "cmd-3" })}
          ${option("gear", "Connect a key", "Settings", { id: "cmd-4" })}
          <p class="palette-heading" role="presentation">Models</p>
          ${option("pulse", "Coconut 4", "Current", { id: "cmd-5" })}
          ${option("pulse", "Coconut 4 mini", "Fast", { id: "cmd-6" })}
          ${option("pulse", "Jackfruit 2", "Long answers", { id: "cmd-7" })}
        </div>
        <p class="palette-status" role="status"></p>
        <div class="palette-keys" aria-hidden="true">
          <span><span class="flex gap-0.5"><kbd class="kbd">↑</kbd><kbd class="kbd">↓</kbd></span>Move</span>
          <span><kbd class="kbd">Enter</kbd>Run</span>
          <span class="ml-auto"><kbd class="kbd">Esc</kbd>Close</span>
        </div>
      </dialog>`,
      "h-96",
    )}
  </section>

  <section class="flex flex-col gap-4">
    <div>
      <h2 class="text-h4 text-fg">Opening, loading and waiting</h2>
      <p class="mt-1 max-w-[66ch] text-body-sm text-pretty text-fg-secondary">A disclosure eases open where the browser can. A skeleton breathes until its row arrives. A bar with no value keeps crossing.</p>
    </div>
    <div class="grid grid-cols-2 gap-3">
      <div class="surface-panel p-5">${disclosure("live")}</div>
      <div class="surface-panel flex flex-col gap-5 p-5">
        <div class="field">
          <label for="live-scan" class="flex justify-between text-label text-fg">Scanning<span data-scan-figure class="tabular-nums text-fg-secondary">40%</span></label>
          <progress id="live-scan" class="progress" value="40" max="100">40%</progress>
        </div>
        <div class="field"><label for="live-move">Moving to the Trash</label><progress id="live-move" class="progress"></progress></div>
        <div data-rows class="flex min-h-9 items-center gap-3" aria-busy="true">
          <div class="skeleton size-9 rounded-grape"></div>
          <div class="flex flex-1 flex-col gap-2"><div class="skeleton h-3 w-2/3"></div><div class="skeleton h-3 w-1/3"></div></div>
          <div class="skeleton h-3 w-12"></div>
        </div>
        <button type="button" class="btn btn-outline btn-sm self-start" data-load>Load the row</button>
      </div>
    </div>
  </section>
</main>`;

/** What makes live.html respond. A prototype of the theme's optional script, kept to what the page shows. */
const liveScript = String.raw`
const root = document.documentElement;
const quiet = () => root.hasAttribute("data-reduce") || matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Starts an element's leaving animation and waits for it. With nothing to play, it is over at once. */
async function leave(element) {
  element.setAttribute("data-leaving", "");
  await Promise.allSettled(element.getAnimations().map((animation) => animation.finished));
}

// Theme, and the preview of reduced motion.
document.addEventListener("click", (event) => {
  const set = event.target.closest("[data-set-theme]");
  if (!set) return;
  root.dataset.theme = set.dataset.setTheme;
  for (const other of document.querySelectorAll("[data-set-theme]")) other.setAttribute("aria-pressed", String(other === set));
});
document.addEventListener("change", (event) => {
  if (event.target.matches("[data-reduce]")) root.toggleAttribute("data-reduce", event.target.checked);
});

// Enter and leave: in, a pause, then out, then back to rest.
document.addEventListener("click", async (event) => {
  const play = event.target.closest("[data-motion-play]");
  if (!play || play.disabled) return;
  const name = play.dataset.motionPlay;
  const box = document.querySelector('[data-motion-box="' + name + '"]');
  play.disabled = true;
  box.className = box.className.replace(/ ?animate-\S+/g, "");
  void box.offsetWidth;
  box.classList.add("animate-" + name + "-in");
  await Promise.allSettled(box.getAnimations().map((animation) => animation.finished));
  await new Promise((done) => setTimeout(done, 700));
  box.classList.replace("animate-" + name + "-in", "animate-" + name + "-out");
  await Promise.allSettled(box.getAnimations().map((animation) => animation.finished));
  await new Promise((done) => setTimeout(done, 350));
  box.classList.remove("animate-" + name + "-out");
  play.disabled = false;
});

// Toasts: three at once, the rest wait. A toast stays while the pointer or focus is on it.
const toaster = document.querySelector("[data-toaster]");
const waiting = [];
const LIMIT = 3;
function toast(text, { tone, icon, action, duration = 4000 } = {}) {
  const made = document.createElement("div");
  made.className = "toast" + (tone ? " tone-" + tone : "");
  made.setAttribute("role", tone === "critical" ? "alert" : "status");
  if (icon) made.append(Object.assign(document.createElement("span"), { className: "icon-" + icon }));
  made.append(Object.assign(document.createElement("p"), { textContent: text }));
  let timer;
  const dismiss = async () => {
    clearTimeout(timer);
    if (!made.isConnected || made.hasAttribute("data-leaving")) return;
    await leave(made);
    made.remove();
    const next = waiting.shift();
    if (next) show(next);
  };
  if (action) {
    const button = Object.assign(document.createElement("button"), { type: "button", className: "btn btn-ghost btn-sm", textContent: action.label });
    button.addEventListener("click", () => { action.run(); dismiss(); });
    made.append(button);
  }
  const start = () => { timer = setTimeout(dismiss, duration); };
  made.addEventListener("pointerenter", () => clearTimeout(timer));
  made.addEventListener("pointerleave", start);
  made.addEventListener("focusin", () => clearTimeout(timer));
  made.addEventListener("focusout", start);
  const entry = { made, start };
  if (toaster.childElementCount >= LIMIT) waiting.push(entry);
  else show(entry);
  return { dismiss };
}
function show({ made, start }) {
  toaster.append(made);
  start();
}
const note = document.querySelector("[data-undo-note]");
document.addEventListener("click", (event) => {
  const kind = event.target.closest("[data-toast]")?.dataset.toast;
  if (!kind) return;
  if (kind === "plain") toast("Message copied");
  if (kind === "saved") toast("Saved to Macintosh HD", { tone: "normal", icon: "check" });
  if (kind === "failed") toast("Couldn't save. Check your connection.", { tone: "critical", icon: "warning-circle", duration: 8000, action: { label: "Try again", run() { toast("Saved to Macintosh HD", { tone: "normal", icon: "check" }); } } });
  if (kind === "undo") {
    note.textContent = "The message is gone.";
    toast("Message deleted", { icon: "trash", duration: 6000, action: { label: "Undo", run() { note.textContent = "The message is back."; } } });
  }
});

// Tabs: a press chooses, and the arrow keys move and choose.
function choose(tab) {
  const list = tab.closest('[role="tablist"]');
  for (const other of list.querySelectorAll('[role="tab"]')) {
    const on = other === tab;
    other.setAttribute("aria-selected", String(on));
    other.tabIndex = on ? 0 : -1;
    const panel = document.getElementById(other.getAttribute("aria-controls"));
    if (panel) panel.hidden = !on;
  }
}
document.addEventListener("click", (event) => {
  const tab = event.target.closest('[role="tab"][aria-controls]');
  if (tab && !tab.disabled) choose(tab);
  const item = event.target.closest("[data-segmented] .segmented-item");
  if (item) for (const other of item.parentElement.children) other.setAttribute("aria-pressed", String(other === item));
});
document.addEventListener("keydown", (event) => {
  const tab = event.target.closest?.('[role="tab"]');
  if (!tab) return;
  const tabs = [...tab.closest('[role="tablist"]').querySelectorAll('[role="tab"]:not(:disabled)')];
  const at = tabs.indexOf(tab);
  const to = { ArrowRight: tabs[(at + 1) % tabs.length], ArrowLeft: tabs[(at - 1 + tabs.length) % tabs.length], Home: tabs[0], End: tabs[tabs.length - 1] }[event.key];
  if (!to) return;
  event.preventDefault();
  to.focus();
  choose(to);
});

// A menu: focus goes to the chosen row when it opens, the arrow keys move, and a choice closes it.
const sortMenu = document.getElementById("live-menu");
sortMenu.addEventListener("toggle", (event) => {
  if (event.newState === "open") (sortMenu.querySelector('[aria-checked="true"]') ?? sortMenu.querySelector(".menu-item")).focus();
});
sortMenu.addEventListener("keydown", (event) => {
  const items = [...sortMenu.querySelectorAll(".menu-item")];
  const at = items.indexOf(document.activeElement);
  const to = { ArrowDown: items[(at + 1) % items.length], ArrowUp: items[(at - 1 + items.length) % items.length], Home: items[0], End: items[items.length - 1] }[event.key];
  if (!to) return;
  event.preventDefault();
  to.focus();
});
sortMenu.addEventListener("click", (event) => {
  const item = event.target.closest(".menu-item");
  if (!item) return;
  for (const other of sortMenu.querySelectorAll(".menu-item")) other.setAttribute("aria-checked", String(other === item));
  document.querySelector("[data-menu-label]").textContent = "Sort by " + item.textContent.toLowerCase();
  sortMenu.hidePopover();
});

// The palette: filter, move, run.
const palette = document.querySelector("[data-palette]");
const field = palette.querySelector("input");
const scrim = document.querySelector("[data-palette-scrim]");
const status = palette.querySelector(".palette-status");
const said = document.querySelector("[data-palette-note]");
const rows = () => [...palette.querySelectorAll('[role="option"]')].filter((row) => !row.hidden);
function mark(row) {
  for (const other of palette.querySelectorAll('[role="option"]')) other.setAttribute("aria-selected", String(other === row));
  if (row) {
    field.setAttribute("aria-activedescendant", row.id);
    row.scrollIntoView({ block: "nearest" });
  } else field.removeAttribute("aria-activedescendant");
}
function filter() {
  const words = field.value.toLowerCase().split(/\s+/).filter(Boolean);
  for (const row of palette.querySelectorAll('[role="option"]')) row.hidden = !words.every((word) => row.textContent.toLowerCase().includes(word));
  for (const heading of palette.querySelectorAll(".palette-heading")) {
    let next = heading.nextElementSibling;
    let any = false;
    while (next && !next.matches(".palette-heading")) { any ||= !next.hidden; next = next.nextElementSibling; }
    heading.hidden = !any;
  }
  const shown = rows();
  palette.querySelector(".palette-list").hidden = shown.length === 0;
  status.textContent = shown.length ? "" : "Nothing matches " + field.value.trim().slice(0, 40) + ".";
  mark(shown[0]);
}
function open() {
  if (palette.open) return;
  field.value = "";
  scrim.hidden = false;
  palette.show();
  filter();
  field.focus({ preventScroll: true });
}
function close() {
  if (!palette.open) return;
  palette.close();
  scrim.hidden = true;
}
function run(row) {
  said.textContent = "Ran: " + row.querySelector(".truncate").textContent;
  close();
}
document.addEventListener("click", (event) => {
  if (event.target.closest("[data-palette-open]")) return open();
  if (event.target.closest("[data-palette-close]") || event.target === scrim) return close();
  const row = event.target.closest('[data-palette] [role="option"]');
  if (row) run(row);
});
palette.addEventListener("pointermove", (event) => {
  const row = event.target.closest('[role="option"]');
  if (row && row.getAttribute("aria-selected") !== "true") mark(row);
});
field.addEventListener("input", filter);
document.addEventListener("keydown", (event) => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") { event.preventDefault(); return palette.open ? close() : open(); }
  if (!palette.open) return;
  const shown = rows();
  const at = shown.findIndex((row) => row.getAttribute("aria-selected") === "true");
  if (event.key === "Escape") { event.preventDefault(); close(); }
  else if (event.key === "ArrowDown") { event.preventDefault(); mark(shown[(at + 1) % shown.length]); }
  else if (event.key === "ArrowUp") { event.preventDefault(); mark(shown[(at - 1 + shown.length) % shown.length]); }
  else if (event.key === "Enter" && shown[at]) { event.preventDefault(); run(shown[at]); }
});

// A bar that fills, and a row that arrives.
const bar = document.getElementById("live-scan");
const figure = document.querySelector("[data-scan-figure]");
setInterval(() => {
  bar.value = bar.value >= 100 ? 0 : Math.min(100, bar.value + 12);
  figure.textContent = Math.round(bar.value) + "%";
}, 1400);
document.addEventListener("click", (event) => {
  const load = event.target.closest("[data-load]");
  if (!load) return;
  const holder = document.querySelector("[data-rows]");
  if (holder.hasAttribute("aria-busy")) {
    holder.removeAttribute("aria-busy");
    holder.dataset.skeleton = holder.innerHTML;
    holder.innerHTML = '<span class="animate-fade-in grid size-9 shrink-0 place-items-center rounded-grape bg-fill text-fg-secondary"><span class="icon-image"></span></span><span class="animate-fade-in flex min-w-0 flex-1 flex-col"><span class="truncate text-label text-fg">Photos Library</span><span class="text-body-sm text-fg-secondary">Images</span></span><span class="animate-fade-in text-body-sm tabular-nums text-fg">214.2 GB</span>';
    load.textContent = "Show the skeleton";
  } else {
    holder.innerHTML = holder.dataset.skeleton;
    holder.setAttribute("aria-busy", "true");
    load.textContent = "Load the row";
  }
});

for (const box of document.querySelectorAll("input[data-indeterminate]")) box.indeterminate = true;
`;
/** The preview of reduced motion: what the theme does for the system setting, switched by hand on this page alone. */
const liveCss = `[data-reduce] *,[data-reduce] *::before,[data-reduce] *::after,[data-reduce] *::details-content{animation:none!important;transition:none!important}`;

/* ---------------------------------------------------------------- compile and write */

const PAGES = {
  components: { body: componentsPage, title: "Components", css: todayCss },
  choices: { body: choicesPage, title: "Three looks to pick", css: choicesCss },
  touch: { body: touchPage, title: "Under a finger" },
  playground: { body: playgroundPage, title: "A demo you can change" },
  live: { body: livePage, title: "The parts that move", css: liveCss, script: liveScript, inline: true },
};

mkdirSync(path.join(UI, "dist"), { recursive: true });
const folder = mkdtempSync(path.join(UI, "dist", ".proto-"));
let compiled;
try {
  for (const [name, page] of Object.entries(PAGES)) writeFileSync(path.join(folder, `${name}.html`), page.body + (page.script ?? ""));
  writeFileSync(path.join(folder, "extra.css"), `${tonesCss}\n${masksCss}\n`);
  writeFileSync(
    path.join(folder, "in.css"),
    `@import "tailwindcss" source(none);\n@import "../../src/styles/index.css";\n@import "./extra.css";\n@import "${path.join(HERE, "proto.css")}";\n@source "./*.html";\n@source inline("duration-bloom ease-bloom");\n`,
  );
  execFileSync(path.join(UI, "node_modules/.bin/tailwindcss"), ["-i", path.join(folder, "in.css"), "-o", path.join(folder, "out.css"), "--minify"], { cwd: UI, stdio: "pipe" });
  compiled = readFileSync(path.join(folder, "out.css"), "utf8");
} finally {
  rmSync(folder, { recursive: true, force: true });
}

/** The theme's font rules load from a site's /fonts/. From a checkout the files are the package's, by a relative path. */
const fromCheckout = compiled.replaceAll('url("/fonts/', 'url("../../../../packages/ui/fonts/').replaceAll("url(/fonts/", "url(../../../../packages/ui/fonts/");
/**
 * A page shown inside a reply has nothing beside it to load, and no viewport units. So it carries the two families it
 * is set in, whole and unmodified, and drops the rules for the files it leaves out. The stand-in fonts stay.
 */
function selfContained(css) {
  const faces = [];
  const rest = css.replace(/@font-face\{[^}]*\}/g, (rule) => {
    if (!rule.includes("url(")) return rule;
    return "";
  });
  for (const family of ["Neon", "Argon"]) {
    const file = readFileSync(path.join(UI, "fonts", `Monaspace${family}Variable.woff2`)).toString("base64");
    faces.push(`@font-face{font-family:"Monaspace${family}Variable";font-stretch:100% 125%;font-style:normal;font-weight:200 800;font-display:swap;src:url("data:font/woff2;base64,${file}") format("woff2")}`);
  }
  return faces.join("") + rest.replaceAll("100dvh", "56rem");
}

const boot = `for (const box of document.querySelectorAll("input[data-indeterminate]")) box.indeterminate = true;`;
for (const [name, page] of Object.entries(PAGES)) {
  const css = (page.inline ? selfContained(compiled) : fromCheckout) + (page.css ?? "");
  const script = page.script ?? boot;
  // A page shown inside a reply sits on the reply's own background, and draws its canvas as a box of its own.
  const frame = page.inline ? "html,body{background:transparent!important}" : "";
  const html = `<!doctype html><html lang="en" data-theme="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${page.title}</title><style>${css}${frame}</style></head><body class="${page.inline ? "" : "bg-canvas text-fg"}">${page.body}<script type="module">${script}</script></body></html>\n`;
  writeFileSync(path.join(HERE, `${name}.html`), html);
  console.log(`${name}.html ${(html.length / 1024).toFixed(0)} KB`);
}

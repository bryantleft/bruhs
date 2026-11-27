#!/usr/bin/env node
/**
 * build.mjs: writes index.html beside it, which sets each shift's pictures side by side, drawn by the real theme.
 *
 * The pictures are the record: each was taken from the apps as they were built at the project's start and as they
 * are built at its end. This script only lays them out. A picture taken at twice or three times the size says so in
 * its name (@2x, @3x) and is drawn at its true size.
 *
 *   node docs/superpowers/specs/2026-11-26-motion-and-components/shifts/build.mjs
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const UI = path.resolve(HERE, "../../../../../packages/ui");

/* ---------------------------------------------------------------- a picture */

/** The file of a picture, by its name, and the size it is drawn at. */
function picture(name) {
  const file = ["", "@2x", "@3x"].map((scale) => `${name}${scale}.png`).find((candidate) => existsSync(path.join(HERE, candidate)));
  if (!file) throw new Error(`no picture named ${name}`);
  const scale = Number(file.match(/@(\d)x/)?.[1] ?? 1);
  const header = readFileSync(path.join(HERE, file)).subarray(16, 24);
  return { file, width: Math.round(header.readUInt32BE(0) / scale), height: Math.round(header.readUInt32BE(4) / scale) };
}

const code = (text) => `<code class="code-inline">${text}</code>`;
/** One picture under its label. `alt` says what it shows to someone who can't see it. */
function shot(label, name, alt) {
  const { file, width, height } = picture(name);
  return `<figure class="flex min-w-0 flex-col gap-2">
    <figcaption class="text-label-sm text-fg-secondary">${label}</figcaption>
    <div class="w-fit max-w-full overflow-hidden rounded-grape border border-hairline"><img src="${file}" width="${width}" height="${height}" alt="${alt}" loading="lazy" class="block h-auto max-w-full" /></div>
  </figure>`;
}
/** Two pictures beside each other where there is room, and one over the other where there is not. */
const side = (...shots) => `<div class="grid items-start gap-x-6 gap-y-4 md:grid-cols-2">${shots.join("")}</div>`;
const stack = (...shots) => `<div class="grid gap-4">${shots.join("")}</div>`;
const three = (...shots) => `<div class="grid items-start gap-x-6 gap-y-4 md:grid-cols-3">${shots.join("")}</div>`;
const sub = (words) => `<p class="mt-6 mb-3 text-label text-fg">${words}</p>`;

/** One shift: what the design says of it, where it shows, and its pictures. */
function shift(id, title, words, body) {
  return `<section id="${id}" class="border-t border-hairline py-10">
  <h3 class="mb-2 max-w-[60ch] text-h3 text-balance text-fg">${title}</h3>
  <p class="mb-6 max-w-[70ch] text-body-sm text-pretty text-fg-secondary">${words}</p>
  ${body}
</section>`;
}
const part = (id, title, words) => `<header id="${id}" class="pt-14 pb-8">
  <h2 class="mb-2 text-h2 text-fg">${title}</h2>
  <p class="max-w-[70ch] text-body text-pretty text-fg-secondary">${words}</p>
</header>`;

/* ---------------------------------------------------------------- the shifts */

const ships = [
  shift(
    "chosen-row",
    "The chosen row of a menu takes the selection tint",
    "The row under the pointer keeps the plain fill. Before, both looked the same, and three apps wrote the tint themselves, each spelled differently. Pith's lists already wrote it by hand, so they are as they were.",
    sub("The site's phone dock, its menu of copy formats") +
      side(shot("Before", "chosen-row-dock-before", "A menu of five formats. Class is chosen and has a check, on the plain surface."), shot("After", "chosen-row-dock-after", "The same menu. The Class row is tinted.")) +
      sub("The chat app's list of models, in its settings") +
      side(shot("Before", "chosen-row-models-before", "A list of models. The chosen one has a faint gray fill."), shot("After", "chosen-row-models-after", "The same list. The chosen model is tinted.")),
  ),
  shift(
    "disabled-row",
    "A row that is a disabled native button looks disabled",
    `One list: the disk map's items as a screen reader reaches them, which shows only while focus is in it. The class only styled ${code("aria-disabled")}. It is in Pith's disk map too, where it is the one change. Here the list holds a folder that could not be read and another volume, which can't be chosen.`,
    sub("Dark") +
      side(shot("Before", "disabled-row-before-dark", "Four rows. The two that can't be chosen look like the other two."), shot("After", "disabled-row-after-dark", "The same rows. The two that can't be chosen are dim.")) +
      sub("Light") +
      side(shot("Before", "disabled-row-before-light", "The same list on a light surface, all four rows alike."), shot("After", "disabled-row-after-light", "The same list on a light surface, with two rows dim.")),
  ),
  shift(
    "under-a-finger",
    "Under a finger, a row in a stack is 44px tall",
    "A control that stands alone takes a 44px target around it and keeps its look, so that part has nothing to show. The chat app's settings as a phone draws them: a row was 33px. Every app gets this, on touch screens only.",
    side(shot("Before", "finger-before", "The settings panel on a phone, with its models in rows 33px tall."), shot("After", "finger-after", "The same panel, with its models in rows 44px tall.")),
  ),
  shift(
    "sliding-marks",
    "The raised part of a segmented control slides to the next choice, and so does the line under a tab",
    "Before, each moved at once, so there is no before to show. These are four moments of the slide, held still: the choice it leaves, 35% and 70% of the way, and the choice it reaches. A browser without anchor positioning still moves the mark at once, and so does every browser for someone who asked for less motion.",
    sub("The site's copy format, from Class to Hex") +
      stack(...[0, 35, 70, 100].map((share) => shot(share === 0 ? "At the start" : share === 100 ? "At the end" : `${share}% of the way`, `slide-segmented-${share}`, `The control with its raised part ${share === 0 ? "on Class" : share === 100 ? "on Hex" : "between Class and Hex"}.`))) +
      sub("A tab list, from the first tab to the third") +
      stack(...[0, 35, 70, 100].map((share) => shot(share === 0 ? "At the start" : share === 100 ? "At the end" : `${share}% of the way`, `slide-tabs-${share}`, `Four tabs with the line ${share === 0 ? "under the first" : share === 100 ? "under the third" : "between the first and the third"}.`))),
  ),
  shift(
    "toggle",
    "A toggle's knob is a quiet gray when it is off and dark when it is on",
    "The recipe's was white in both, which is not in the palette, and a light knob from the palette is 2.9:1 on the accent. The recipe was also held in dark, even on a light page. The site's Forms page. No app used the recipe.",
    sub("Dark") +
      stack(shot("Before", "toggle-before-dark", "One toggle, off, with a white knob."), shot("After", "toggle-after-dark", "Three toggles. The one that is on has a dark knob on the accent. The two that are off have gray knobs.")) +
      sub("Light") +
      stack(shot("Before", "toggle-before-light", "The same toggle on a light page, drawn on a dark box."), shot("After", "toggle-after-light", "The three toggles on a light surface.")),
  ),
  shift(
    "chat-palette-and-toasts",
    "The chat app's palette and its toasts are the theme's own",
    "The palette gains a scrim and a line of keys, and opens in the middle of the window near its top, wherever the chat is scrolled to. The model in use is marked Current where it was set in bold. Toasts are floating surfaces with the menu's corners, and carry an icon.",
    sub("The palette, after Down is pressed once") +
      side(shot("Before", "palette-before", "A list of models in a box over the chat, with nothing dimmed behind it."), shot("After", "palette-after", "A wider list with a search field, a key to close it and a line of keys under it. The chat behind is dimmed.")) +
      sub("A toast, after a message is deleted") +
      side(shot("Before", "toast-before", "A small flat box that says Message deleted, with Undo."), shot("After", "toast-after", "A raised, rounded box with a bin, Message deleted and Undo.")),
  ),
  shift(
    "landing-fade",
    "The landing page fades out when a link is pressed",
    `It was written to and never did: the entering animation held it visible. The middle picture is the page as it was, a tenth of a second after a press. ${code("data-leaving")} is set and its strength reads 1. The last is the page as it is, held where the fade has half gone. The face is outside the part that fades.`,
    three(shot("At rest", "fade-rest", "The landing page: Bruhs, a face, and a line of three links."), shot("Before, after a press", "fade-before", "The same page, unchanged."), shot("After, after a press", "fade-after", "The same page with its words half faded. The face is as strong as it was.")),
  ),
  shift(
    "web-trail",
    "Where the map stands in Pith's web trail is plain text",
    `It was a blueberry tint. The trail is the theme's ${code("breadcrumb")} now, so its carets are the class's, and the last crumb is words and no longer a button. The web app only.`,
    stack(shot("Before", "trail-before", "A trail of four places. The last, Movies, sits on a blue tint."), shot("After", "trail-after", "The same trail. Movies is plain words in the foreground color.")),
  ),
];

const small = [
  shift(
    "web-banners",
    "Pith's web banners",
    `A 10% fill with words at the fruit's 100 became ${code("alert")}: a 16% fill with words at 200. The icon stays in the ink. Each banner is 4px taller, from the class's own padding, and keeps its square corners with a utility.`,
    sub("A scan that failed") +
      stack(shot("Before", "banner-failed-before", "A dark red strip across the page: The scanner could not start."), shot("After", "banner-failed-after", "The same strip, a little stronger and a little taller.")) +
      sub("Folders that were skipped") +
      stack(shot("Before", "banner-warning-before", "A dark yellow strip across the page with two lines of words."), shot("After", "banner-warning-after", "The same strip, a little stronger and a little taller.")),
  ),
  shift(
    "web-note",
    "Pith's web note beside the map",
    `A well became a neutral ${code("alert")}: the field's fill and a ring. Its words have a slightly narrower column, and break one word earlier.`,
    side(shot("Before", "note-before", "A note with an icon: Click a block to inspect or delete it."), shot("After", "note-after", "The same note, with a little more room round its icon.")),
  ),
  shift(
    "web-badge",
    "Pith's web stat badge",
    `A small capital label on a card tone became the neutral ${code("badge")}, as on the Mac. It reads Bulk or Standard, in words, where it was the engine's own code set in capitals.`,
    side(shot("Before", "badge-before", "Scan time, with a small label that reads BULK."), shot("After", "badge-after", "Scan time, with a badge that reads Bulk.")),
  ),
  shift(
    "web-dialog-error",
    "Pith's web dialog error",
    `A 10% fill with grape corners became a critical ${code("alert")}: a 16% fill with lychee corners.`,
    side(shot("Before", "dialog-error-before", "A dialog that asks to move a file to the Trash, with an error in a faint red box."), shot("After", "dialog-error-after", "The same dialog. The error's box is a little stronger and rounder.")),
  ),
  shift(
    "web-share-bars",
    "Pith's web share bars",
    `A track in the card tone became ${code("meter")}: a track in the field's fill. It stays 6px. Each is a real meter now, with a value a screen reader can read.`,
    side(shot("Before", "share-bars-before", "Three kinds of file, each with a bar of its share on a dark track."), shot("After", "share-bars-after", "The same three bars on a slightly lighter track.")),
  ),
  shift(
    "landing-links",
    "The landing page's three links",
    `A full underline, and words that lighten under the pointer, became ${code("link")}: a line at 40% that strengthens under the pointer. Each keeps its fruit, by a tone.`,
    sub("At rest") +
      stack(shot("Before", "links-before", "Three links in yellow, blue and green, each fully underlined."), shot("After", "links-after", "The same three links with fainter underlines.")) +
      sub("With the pointer on the middle one") +
      stack(shot("Before", "links-hover-before", "The middle link's words are lighter."), shot("After", "links-hover-after", "The middle link's underline is stronger.")),
  ),
  shift(
    "domains-error",
    "The domains app's error line",
    `${code("lychee-300")} became ${code("field-error")}: the critical role, ${code("lychee-400")}.`,
    stack(shot("Before", "domains-error-before", "A field with a red edge, and a pale red line under it: Names need at least 3 characters."), shot("After", "domains-error-after", "The same field. The line under it is a stronger red.")),
  ),
];

const found = [
  shift(
    "web-strip",
    "The web app's strip of figures is 4px shorter, and its four figures stand on one line",
    "The engine's label used to make its row taller than the other three, so Scan time's figure stood 4px lower than the rest. A badge is taller still, so it is set to add nothing to its row. Where the banner of skipped folders shows under the strip, it grew by the same 4px, so everything below sits where it did. Where it does not, everything below sits 4px higher.",
    stack(shot("Before", "strip-before", "Four figures in a strip. The last, Scan time, stands a little lower than the other three."), shot("After", "strip-after", "The same strip, a little shorter, with all four on one line.")),
  ),
  shift(
    "web-tiles",
    "The web app's three tinted tiles take a tone's own fill",
    "A tile that holds an icon wrote its tint by hand: 10% or 15% of the fruit, with the icon at 300. Each is a tone now, with the tone's 16% fill and the icon in the tone's ink, 400: the header's, the idle page's and the dialog's. This is the idle page's, which changed most.",
    side(shot("Before", "tile-before", "A rounded tile with a disk drawn in blue, on a faint blue fill."), shot("After", "tile-after", "The same tile, its fill a little stronger.")),
  ),
  shift(
    "chat-checkbox",
    "The chat app's checkbox is the theme's",
    `The system's box with an accent became ${code("checkbox")}: 16px, with the theme's check. The design names the class for the chat app and does not list the shift. The words beside it, and the label over the key, keep the panel's own small type.`,
    side(shot("Before", "checkbox-before", "A small checked box drawn by the system, beside Remember keys on this device."), shot("After", "checkbox-after", "A larger checked box drawn by the theme, beside the same words.")),
  ),
];

const body = `<main class="mx-auto max-w-[76rem] px-6 pt-12 pb-24">
<p class="mb-3 text-label-sm text-fg-tertiary">Motion and components</p>
<h1 class="mb-4 text-h1 text-fg">What changed in what ships</h1>
<p class="max-w-[70ch] text-body-lg text-pretty text-fg-secondary">The design listed every way an app would look different once the project was built. Each row of its two lists is here, as it was at the project's start and as it is at its end. Three more turned up in the build, and are last.</p>
<nav aria-label="On this page" class="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-body-sm">
  <a class="link" href="#ships">What changes in what already ships</a>
  <a class="link" href="#small">Small shifts when an app takes a class</a>
  <a class="link" href="#found">Not on the design's lists</a>
  <a class="link" href="#how">How these were taken</a>
</nav>
${part("ships", "What changes in what already ships", "The design's first list: eight changes it asked for by name.")}
${ships.join("\n")}
${part("small", "Small shifts when an app takes a class", "The design's second list. An app that moves onto a class keeps its own size and shape with a utility, and takes the class's colors, which shifts each of these a little.")}
${small.join("\n")}
${part("found", "Not on the design's lists", "Found by picturing the apps at the end against the start. Each is open to a no.")}
${found.join("\n")}
<section id="how" class="border-t border-hairline pt-10">
  <h2 class="mb-3 text-h3 text-fg">How these were taken</h2>
  <div class="grid max-w-[70ch] gap-3 text-body-sm text-pretty text-fg-secondary">
    <p>Every picture is headless Chrome on the real build of an app, with no drawing by hand. Most of the pictures from before were taken on 26 November 2026 at commit ${code("cce6b2f")}, before the project's first change, by the same scripts that took the pictures from after.</p>
    <p>The phone dock's menu was pictured at ${code("d41a8bb")}, the commit before chosen rows changed. Three befores were taken at the end, from an export of an older commit built outside the checkout: the chat app's palette and toast and the landing page's links from ${code("7ad6476")}, the commit before each changed, and the landing page's fade from ${code("cce6b2f")}. Pith's list is its page as built at ${code("cce6b2f")}, kept from then.</p>
    <p>A phone is Chrome's own emulation: a coarse pointer, 390px wide. A slide is held still by pausing its transition part of the way. The landing page's fade is slowed and held where its strength is one half, since at its own speed it is over in a quarter of a second.</p>
    <p>The chat app asks another host for each model's logo. Nothing was asked of another host here, so a logo shows as a missing picture, before and after alike.</p>
    <p>Pith's disk map and Outside's site are not here. Outside's site matches its pictures from the project's start, pixel for pixel. Pith's disk map does too in Chrome, but for the one list above. In the system's WebKit it matches a picture of the page from before taken the same day: the picture taken at the project's start no longer matches on this Mac, for the old page and the new one alike.</p>
  </div>
</section>
</main>`;

/* ---------------------------------------------------------------- the page */

mkdirSync(path.join(UI, "dist"), { recursive: true });
const folder = mkdtempSync(path.join(UI, "dist", ".shifts-"));
let compiled;
try {
  writeFileSync(path.join(folder, "index.html"), body);
  writeFileSync(path.join(folder, "in.css"), `@import "tailwindcss" source(none);\n@import "../../src/styles/index.css";\n@source "./*.html";\n`);
  execFileSync(path.join(UI, "node_modules/.bin/tailwindcss"), ["-i", path.join(folder, "in.css"), "-o", path.join(folder, "out.css"), "--minify"], { cwd: UI, stdio: "pipe" });
  compiled = readFileSync(path.join(folder, "out.css"), "utf8");
} finally {
  rmSync(folder, { recursive: true, force: true });
}
/** The theme's font rules load from a site's /fonts/. From a checkout the files are the package's, by a relative path. */
const css = compiled.replaceAll('url("/fonts/', 'url("../../../../../packages/ui/fonts/').replaceAll("url(/fonts/", "url(../../../../../packages/ui/fonts/");
const html = `<!doctype html><html lang="en" data-theme="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>What changed in what ships</title><style>${css}</style></head><body class="bg-canvas text-fg">${body}</body></html>\n`;
writeFileSync(path.join(HERE, "index.html"), html);
console.log(`index.html ${(html.length / 1024).toFixed(0)} KB, ${[...body.matchAll(/<img /g)].length} pictures`);

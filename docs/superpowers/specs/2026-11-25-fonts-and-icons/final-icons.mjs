#!/usr/bin/env node
/**
 * final-icons.mjs: writes final-icons.html beside it, the sheet Bryant signs the icons off on.
 *
 * Every icon Bruhs draws, as the theme's own classes draw it: the 47 core icons beside Phosphor's of the same name,
 * the Bruh's seven faces and the nine fruits. Each is at 16, 20 and 24 on dark and on light, and the 16px drawing is
 * shown as a standard screen paints it, one sample to a pixel, enlarged.
 *
 * The page is built with the real theme: Tailwind compiles packages/ui for the classes the page names, and the
 * stylesheet is written into the page. It loads Monaspace from the package by a relative path, so open it from a
 * checkout. Run it again after a drawing changes:
 *
 *   node docs/superpowers/specs/2026-11-25-fonts-and-icons/final-icons.mjs
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const UI = path.resolve(HERE, "../../../../packages/ui");
const table = (name) => JSON.parse(readFileSync(path.join(UI, "src/lib/icons", `${name}.json`), "utf8"));
const [phosphor, bruhs, core] = [table("phosphor"), table("bruhs"), table("core")];

const FACES = ["bruh", "bruh-happy", "bruh-sad", "bruh-surprised", "bruh-wink", "bruh-asleep", "bruh-dead"];
const FRUITS = ["lychee", "persimmon", "durian", "pandan", "blueberry", "mangosteen", "dragonfruit", "rambutan", "longan"];
const alone = Object.keys(bruhs).filter((name) => !(name in core));
if ([...FACES, ...FRUITS].sort().join() !== [...alone].sort().join()) throw new Error("The faces and fruits listed here are not the ones the theme draws.");

const SIZES = [16, 20, 24];
const written = (name, size) => (size === 16 ? `icon-${name}` : `icon-${name}/${size}`);
/** An icon as its class draws it. */
const ours = (name, size, more = "", id = "") => `<span${id ? ` id="${id}"` : ""} class="${`${written(name, size)} ${more}`.trim()}"></span>`;
/** Phosphor's drawing of the same name: its bold cut at 16 and its regular cut above, as the class drew it before. */
const theirs = (name, size, id = "") =>
  `<svg${id ? ` id="${id}"` : ""} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="${size}" height="${size}" fill="currentColor" aria-hidden="true" class="shrink-0">${phosphor[name][size === 16 ? 0 : 1].map((d) => `<path d="${d}"/>`).join("")}</svg>`;
/** A drawing as a standard screen paints it: one sample to a pixel, enlarged. The script at the foot fills it in. */
const pixels = (from, size, zoom) => `<canvas data-pixels="${from}" data-size="${size}" style="width:${size * zoom}px;height:${size * zoom}px" class="shrink-0 rounded-seed bg-well [image-rendering:pixelated]"></canvas>`;

const group = (items) => `<span class="flex items-center gap-2">${items.join("")}</span>`;
const island = (theme, inner, more = "") => `<div data-theme="${theme}" class="${`flex items-center justify-between rounded-grape bg-canvas px-2.5 py-1.5 text-fg inset-ring inset-ring-hairline ${more}`.trim()}">${inner}</div>`;
const row = (cells) => `<div class="grid grid-cols-[7rem_12.25rem_12.25rem_10.25rem] items-center gap-x-3">${cells.join("")}</div>`;
const name = (text) => `<span class="text-label-sm wrap-break-word text-fg-secondary">${text}</span>`;
const head = (cells) => `<div class="mb-1 grid grid-cols-[7rem_12.25rem_12.25rem_10.25rem] items-end gap-x-3 text-label-sm text-fg-tertiary">${cells.map((cell) => `<span>${cell}</span>`).join("")}</div>`;
const pair = (left, right) => `<span class="flex justify-between px-2.5"><span>${left}</span><span>${right}</span></span>`;

const coreRows = Object.keys(core).map((icon) =>
  row([
    name(icon),
    ...["dark", "light"].map((theme) =>
      island(theme, group(SIZES.map((size) => ours(icon, size, "", theme === "dark" && size === 16 ? `ours-${icon}` : ""))) + group(SIZES.map((size) => theirs(icon, size, theme === "dark" && size === 16 ? `theirs-${icon}` : "")))),
    ),
    `<span data-theme="dark" class="flex gap-1 text-fg">${pixels(`ours-${icon}`, 16, 5)}${pixels(`theirs-${icon}`, 16, 5)}</span>`,
  ]),
);

const faceRows = FACES.map((icon) =>
  row([
    name(icon),
    ...["dark", "light"].map((theme) =>
      island(theme, [...SIZES.map((size) => ours(icon, size, "", theme === "dark" ? `ours-${icon}-${size}` : "")), ours(icon, 24, "size-10")].join(""), "min-h-13"),
    ),
    `<span data-theme="dark" class="flex items-center gap-1 text-fg">${pixels(`ours-${icon}-16`, 16, 5)}${pixels(`ours-${icon}-20`, 20, 4)}</span>`,
  ]),
);

const fruitRows = FRUITS.map((icon) =>
  row([
    name(icon),
    ...["dark", "light"].map((theme) =>
      island(
        theme,
        // In its own color: a light shade on dark, and a dark one on light. Then in the text's color, like any icon.
        `<span class="flex items-center gap-2 text-${icon}-${theme === "dark" ? 400 : 700}">${SIZES.map((size) => ours(icon, size)).join("")}</span>${group(SIZES.map((size) => ours(icon, size, "", theme === "dark" ? `ours-${icon}-${size}` : "")))}`,
      ),
    ),
    `<span data-theme="dark" class="flex items-center gap-1 text-fg">${pixels(`ours-${icon}-16`, 16, 5)}${pixels(`ours-${icon}-24`, 24, 3)}</span>`,
  ]),
);

/** The icons at work, in the theme's own components. */
const atWork = (theme) => `<div data-theme="${theme}" class="flex flex-col gap-5 rounded-lychee bg-canvas p-5 text-fg inset-ring inset-ring-hairline">
  <div class="flex flex-wrap items-center gap-2">
    <button type="button" class="btn btn-primary pl-2"><span class="icon-magnifying-glass"></span>Search</button>
    <button type="button" class="btn btn-outline pl-2"><span class="icon-copy"></span>Copy</button>
    <button type="button" class="btn btn-ghost btn-icon" aria-label="Settings"><span class="icon-gear"></span></button>
    <button type="button" class="btn btn-ghost btn-icon" aria-label="Close"><span class="icon-x"></span></button>
  </div>
  <div class="popover static w-full" role="menu" aria-label="File">
    <button type="button" class="menu-item" role="menuitem"><span class="icon-link-simple"></span>Copy link</button>
    <button type="button" class="menu-item" role="menuitem" data-highlighted><span class="icon-file-text"></span>Open as text</button>
    <button type="button" class="menu-item" role="menuitem"><span class="icon-lock"></span>Lock</button>
    <button type="button" class="menu-item menu-item-danger" role="menuitem"><span class="icon-trash"></span>Move to Trash</button>
  </div>
  <p class="flex items-center gap-2 text-body-sm text-fg-secondary"><span class="icon-check text-status-normal"></span>Saved a minute ago</p>
  <p class="flex items-center gap-2 text-body-sm text-status-critical"><span class="icon-warning"></span>The disk is nearly full</p>
  <div class="flex flex-col items-center gap-3 py-2 text-center">
    <span class="icon-bruh-asleep/24 size-10 text-fg-tertiary"></span>
    <div>
      <p class="text-label text-fg">Nothing has run yet</p>
      <p class="text-body-sm text-fg-secondary">Start a scan to see what takes up room.</p>
    </div>
  </div>
</div>`;

const section = (title, words, inner) => `<section class="mt-12">
  <h2 class="mb-2 text-h3 text-fg">${title}</h2>
  <p class="mb-5 max-w-[62ch] text-body-sm text-pretty text-fg-secondary">${words}</p>
  ${inner}
</section>`;

const body = `<main class="mx-auto w-[44.5rem] py-12">
  <h1 class="mb-3 text-h1 text-fg">Bruhs' own icons</h1>
  <p class="max-w-[62ch] text-body text-pretty text-fg-secondary">
    Every icon Bruhs draws, as the theme's classes draw it: the ${Object.keys(core).length} core icons, the Bruh's seven faces and the nine fruits.
    Each is at 16, 20 and 24, on dark and on light.
    The last column is a drawing as a standard screen paints it, one sample to a pixel, enlarged.
  </p>
  <p class="mt-3 max-w-[62ch] text-body text-pretty text-fg-secondary">
    Name any you would turn down. A core icon then goes back to Phosphor's drawing, which is the one beside it here.
  </p>
  ${section(
    "Core",
    "Bruhs' drawing is the first three in each box, and Phosphor's of the same name the last three. Bruhs keeps one 1.5px stroke at every size. Phosphor draws its bold cut at 16 and its regular cut above.",
    `${head(["", pair("Bruhs' own", "Phosphor's"), pair("Bruhs' own", "Phosphor's"), "At 16, enlarged"])}<div class="flex flex-col gap-1">${coreRows.join("\n")}</div>`,
  )}
  ${section(
    "The Bruh's faces",
    "A solid disc with the face cut out of it. Each is at 16, 20 and 24, and then the 24 drawing at 40, as an empty state shows one.",
    `${head(["", "On dark", "On light", "At 16 and at 20"])}<div class="flex flex-col gap-1">${faceRows.join("\n")}</div>`,
  )}
  ${section(
    "The fruits",
    "One for each color of the palette. Each is shown in its own color and then in the text's color, which is what an icon takes unless it is given another.",
    `${head(["", pair("Its color", "The text's"), pair("Its color", "The text's"), "At 16 and at 24"])}<div class="flex flex-col gap-1">${fruitRows.join("\n")}</div>`,
  )}
  ${section("At work", "The same classes in the theme's own controls, on dark and on light.", `<div class="grid grid-cols-2 gap-3">${atWork("dark")}${atWork("light")}</div>`)}
</main>`;

/** Reads each drawing back from the page and paints it at one sample to a pixel, in the ink of the text around it. */
const script = `
for (const canvas of document.querySelectorAll("canvas[data-pixels]")) {
  const source = document.getElementById(canvas.dataset.pixels);
  const size = Number(canvas.dataset.size);
  let box, paths;
  if (source instanceof SVGElement) {
    box = source.viewBox.baseVal.width;
    paths = [...source.querySelectorAll("path")].map((path) => path.getAttribute("d"));
  } else {
    // What the class draws: the mask the theme wrote for it.
    const style = getComputedStyle(source);
    const svg = decodeURIComponent(((style.maskImage || style.webkitMaskImage).match(/^url\\(["']?data:image\\/svg\\+xml,(.*?)["']?\\)$/) ?? [])[1] ?? "");
    box = Number((svg.match(/viewBox=["']0 0 (\\d+) /) ?? [])[1]);
    paths = [...svg.matchAll(/<path d=["']([^"']+)["']/g)].map((match) => match[1]);
  }
  canvas.width = canvas.height = size;
  if (!box || !paths.length) continue;
  const context = canvas.getContext("2d");
  context.scale(size / box, size / box);
  context.fillStyle = getComputedStyle(canvas).color;
  for (const d of paths) context.fill(new Path2D(d), "nonzero");
}`;

// Tailwind compiles the theme for the classes the page names. It reads them from the page itself.
mkdirSync(path.join(UI, "dist"), { recursive: true });
const folder = mkdtempSync(path.join(UI, "dist", ".final-icons-"));
let css;
try {
  writeFileSync(path.join(folder, "page.html"), body);
  writeFileSync(path.join(folder, "in.css"), `@import "tailwindcss" source(none);\n@import "../../src/styles/index.css";\n@source "./page.html";\n`);
  execFileSync(path.join(UI, "node_modules/.bin/tailwindcss"), ["-i", path.join(folder, "in.css"), "-o", path.join(folder, "out.css"), "--minify"], { cwd: UI, stdio: "pipe" });
  css = readFileSync(path.join(folder, "out.css"), "utf8");
} finally {
  rmSync(folder, { recursive: true, force: true });
}

// The theme's own font rules load from a site's /fonts/. From a checkout the files are the package's, by a relative path.
const fonts = ["Argon", "Krypton", "Neon", "Radon", "Xenon"]
  .map((family) => `@font-face{font-family:"Monaspace${family}Variable";font-stretch:100% 125%;font-weight:200 800;font-style:normal;src:url("../../../../packages/ui/fonts/Monaspace${family}Variable.woff2") format("woff2")}`)
  .join("");

writeFileSync(
  path.join(HERE, "final-icons.html"),
  `<!doctype html><html lang="en" data-theme="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Bruhs' own icons</title><style>${css}${fonts}</style></head><body class="bg-canvas text-fg">${body}<script>${script}</script></body></html>\n`,
);
console.log(`final-icons.html: ${Object.keys(core).length} core icons, ${FACES.length} faces and ${FRUITS.length} fruits`);

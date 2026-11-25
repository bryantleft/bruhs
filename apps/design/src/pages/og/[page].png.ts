import { readFile } from "node:fs/promises";
import path from "node:path";
import { bruhGeometry } from "@bruhs/theme/logo";
import type { APIRoute } from "astro";
import { type CardFonts, renderCard } from "@/site/card";
import { tokenFile } from "@/site/load";
import { type PageEntry, pages } from "@/site/pages";
import { scales } from "@/site/tokens";

export const prerender = true;

const fileOf = (page: PageEntry): string => (page.path === "/" ? "index" : page.path.slice(1));

export function getStaticPaths() {
  return pages.map((page) => ({ params: { page: fileOf(page) }, props: { page } }));
}

function hex(name: string): string {
  const found = tokenFile.colors[name]?.hex;
  if (!found) throw new Error(`The token file has no color named ${name}.`);
  return found;
}

// The package's own font files, read where the build runs: the site's folder.
let fonts: Promise<CardFonts> | undefined;
const font = (family: string): Promise<Buffer> => readFile(path.resolve(process.cwd(), "node_modules/@bruhs/theme/fonts", `Monaspace${family}Variable.woff`));
const loadFonts = (): Promise<CardFonts> => (fonts ??= Promise.all([font("Krypton"), font("Neon")]).then(([krypton, neon]) => ({ krypton, neon })));

const { base, eye, mouth, faces, viewBox } = bruhGeometry;
const face = faces.original;
const bruh = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}"><circle cx="${base.cx}" cy="${base.cy}" r="${base.r}" fill="${hex("bruh-base")}"/><ellipse cx="${face.leftEye.x}" cy="${face.leftEye.y}" rx="${eye.rx}" ry="${eye.ry}" fill="${hex("bruh-eye")}"/><ellipse cx="${face.rightEye.x}" cy="${face.rightEye.y}" rx="${eye.rx}" ry="${eye.ry}" fill="${hex("bruh-eye")}"/><ellipse cx="${face.mouth.x}" cy="${face.mouth.y}" rx="${mouth.rx}" ry="${mouth.ry}" fill="${hex("bruh-mouth")}"/></svg>`;

const all = scales(tokenFile);
const persimmon = all.find((scale) => scale.key === "persimmon")?.shades.map((shade) => shade.copies.hex as string) ?? [];
/** Colors shows the nine scales by their main shade. Every other page wears the accent's scale. */
const stripFor = (page: PageEntry): string[] => (page.path === "/colors" || page.path === "/" ? all.map((scale) => hex(`${scale.key}-500`)) : persimmon);

export const GET: APIRoute = async ({ props }) => {
  const page = props.page as PageEntry;
  const png = await renderCard(
    {
      name: page.kind === "home" ? "Bruhs" : page.name,
      line: `${page.line}.`,
      group: page.group === "Header" || page.kind === "home" ? "" : page.group,
      strip: stripFor(page),
      colors: { canvas: hex("longan-950"), text: hex("rambutan-100"), secondary: hex("rambutan-400"), tertiary: hex("rambutan-500") },
      bruh,
    },
    await loadFonts(),
  );
  // A copy on a plain buffer: a response body may not sit on one that could be shared between threads.
  return new Response(new Uint8Array(png), { headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=3600" } });
};

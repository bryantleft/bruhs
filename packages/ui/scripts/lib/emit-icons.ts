/**
 * The table of icon drawings: every Phosphor icon's path data in its bold, regular and fill cuts, read from the
 * @phosphor-icons/core package a checkout pins as a development dependency. An installed copy of the theme ships the
 * table itself and never runs this, so nothing here looks for that package until it is asked to.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { packageRoot } from "./theme.ts";

/** The three cuts the theme draws with, in the order the table holds them, and what Phosphor adds to a file's name for each. */
const CUTS = [
  ["bold", "-bold"],
  ["regular", ""],
  ["fill", "-fill"],
] as const;

/** Where the pinned Phosphor package is. Its own exports don't name its package.json, so it is found by folder. */
export function phosphorDir(): string {
  const dir = path.join(packageRoot(), "node_modules/@phosphor-icons/core");
  if (!existsSync(path.join(dir, "package.json"))) {
    throw new Error("@phosphor-icons/core is not installed. It is a development dependency of @bruhs/theme: run `pnpm install` in a checkout.");
  }
  return dir;
}

/** The path data of one of Phosphor's SVG files, in the order it draws them. */
function pathsOf(file: string): string[] {
  const body = readFileSync(file, "utf8").match(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 256 256" fill="currentColor">(.*)<\/svg>\s*$/s)?.[1];
  if (body === undefined) throw new Error(`${file} is not an SVG on Phosphor's 256 grid, filled with the current color.`);
  const paths = [...body.matchAll(/<path d="([^"]+)"\/>/g)].map((match) => match[1]);
  // A shape, a transform or an opacity can't be carried as path data, and a mask made from the paths alone would be wrong.
  if (paths.length === 0 || body.replace(/<path d="[^"]+"\/>/g, "") !== "") throw new Error(`${file} holds something other than plain paths, which the table can't carry.`);
  return paths;
}

/**
 * The table as JSON text: each name with its bold, regular and fill cuts, each a list of path data on a 256 grid. Names
 * are sorted, one to a line, so a change to one icon is one line of a diff.
 */
export function emitIcons(dir: string): string {
  const names = readdirSync(path.join(dir, "assets/regular"))
    .filter((file) => file.endsWith(".svg"))
    .map((file) => file.slice(0, -4))
    .sort();
  const lines = names.map((name) => `${JSON.stringify(name)}: ${JSON.stringify(CUTS.map(([cut, suffix]) => pathsOf(path.join(dir, "assets", cut, `${name}${suffix}.svg`))))}`);
  return `{\n${lines.join(",\n")}\n}\n`;
}

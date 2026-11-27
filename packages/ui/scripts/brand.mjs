#!/usr/bin/env node
/**
 * bruhs-theme-brand — writes an app's favicons, app icons and manifest, and with a flag its logo files and its card,
 * all drawn from the Bruh's geometry and the tokens.
 *
 *   bruhs-theme-brand <folder> --name <name> [--short-name <name>] [--logos] [--card <line>] [--check]
 *
 * <folder> is the app's public folder. --logos adds each expression under bruhs/, in both cuts. --card adds card.png,
 * the card for a shared link, with the app's name and the line given. --check writes nothing and fails, naming each
 * file, when the folder's files are not what the tokens draw. Files of the app's own in the folder are left alone.
 */
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { load } from "./load.mjs";

const usage = "Usage: bruhs-theme-brand <folder> --name <name> [--short-name <name>] [--logos] [--card <line>] [--check]";
const args = process.argv.slice(2);
const usageError = () => {
  console.error(usage);
  process.exit(2);
};
/** A flag's value, or undefined when the flag is absent. A flag with no value, or another flag after it, is a mistake. */
const option = (flag) => {
  const at = args.indexOf(flag);
  if (at < 0) return undefined;
  const value = args[at + 1];
  if (value === undefined || value.startsWith("--")) usageError();
  return value;
};
const folder = args[0] && !args[0].startsWith("--") ? args[0] : undefined;
const name = option("--name");
if (!folder || !name) usageError();
const shortName = option("--short-name");
const line = option("--card");
const logos = args.includes("--logos");
const check = args.includes("--check");

const { CARD_LAYOUT, brandPlan, isCurrent, loadRenderer, sourceOf, stamp } = await load("scripts/lib/brand-files");

/** Ends the command with one line, for a fault of the setup rather than of the command. */
function fail(message) {
  console.error(message);
  process.exit(1);
}
const { icoOf } = await load("src/lib/brand");

/** What the card is drawn from: the app's name and line, in the design site's card, over the nine scales' middle shades. */
async function cardInput() {
  const tokens = JSON.parse(readFileSync(fileURLToPath(new URL("../src/lib/tokens.json", import.meta.url)), "utf8"));
  const hex = (token) => tokens.colors[token].hex;
  const font = (family) => readFileSync(fileURLToPath(new URL(`../fonts/Monaspace${family}Variable.woff`, import.meta.url)));
  const { bruhSvg } = await load("src/lib/brand");
  const scales = ["lychee", "persimmon", "durian", "pandan", "blueberry", "mangosteen", "dragonfruit", "rambutan", "longan"];
  return {
    input: {
      name,
      line,
      group: "",
      strip: scales.map((scale) => hex(`${scale}-500`)),
      colors: { canvas: hex("longan-950"), text: hex("rambutan-100"), secondary: hex("rambutan-400"), tertiary: hex("rambutan-500") },
      bruh: bruhSvg(),
    },
    fonts: { krypton: font("Krypton"), neon: font("Neon") },
  };
}

const card = line ? await cardInput() : undefined;
const digest = (bytes) => createHash("sha256").update(bytes).digest("hex");
// The card's stamp: everything it is drawn from, with the fonts by their hashes.
const cardKey = card && JSON.stringify({ layout: CARD_LAYOUT, input: card.input, fonts: { krypton: digest(card.fonts.krypton), neon: digest(card.fonts.neon) } });
const plan = brandPlan({ name, shortName, logos }, cardKey);
const read = (file) => {
  try {
    return readFileSync(path.join(folder, file));
  } catch {
    return undefined;
  }
};

if (check) {
  const stale = plan.filter((entry) => !isCurrent(entry, read(entry.path))).map((entry) => entry.path);
  if (stale.length) {
    const again = ["bruhs-theme-brand", folder, "--name", JSON.stringify(name), ...(shortName ? ["--short-name", JSON.stringify(shortName)] : []), ...(logos ? ["--logos"] : []), ...(line ? ["--card", JSON.stringify(line)] : [])].join(" ").replace(/"([^" ]+)"/g, "$1");
    console.error(`The brand files in ${folder} are not what the tokens draw: ${stale.join(", ")}.\nRun \`${again}\` and commit the result.`);
    process.exit(1);
  }
  console.log(`bruhs-theme-brand: ${plan.length} files in ${folder} match the tokens`);
} else {
  const render = plan.some((entry) => "svg" in entry || "card" in entry) ? await loadRenderer().catch((error) => fail(error.message)) : undefined;
  for (const entry of plan) {
    const target = path.join(folder, entry.path);
    mkdirSync(path.dirname(target), { recursive: true });
    if ("text" in entry) {
      writeFileSync(target, entry.text);
      continue;
    }
    if ("card" in entry) {
      const { cardSvg } = await load("src/lib/brand-card").catch((error) => {
        if (error?.code !== "ERR_MODULE_NOT_FOUND") throw error;
        fail("bruhs-theme-brand lays a card out with satori and draws it with @resvg/resvg-js. Add both to the app's development dependencies.");
      });
      writeFileSync(target, stamp(render(await cardSvg(card.input, card.fonts), entry.width), sourceOf(entry)));
      continue;
    }
    const png = stamp(render(entry.svg, entry.width), sourceOf(entry));
    writeFileSync(target, entry.ico ? icoOf([{ size: entry.width, data: png }]) : png);
  }
  console.log(`bruhs-theme-brand: wrote ${plan.length} files to ${folder}`);
}

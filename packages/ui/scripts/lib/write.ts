import { readFileSync, writeFileSync } from "node:fs";

/**
 * Writes a generated file, or with `check` leaves it alone and exits 1 when it differs from `content`, naming the
 * command that regenerates it.
 */
export function writeOrCheck(file: string, content: string, check: boolean, regenerate: string): void {
  if (!check) {
    writeFileSync(file, content);
    return;
  }
  let current: string | null = null;
  try {
    current = readFileSync(file, "utf8");
  } catch {}
  if (current !== content) {
    console.error(`${file} is out of date with the bruhs tokens. Run \`${regenerate}\` and commit it.`);
    process.exit(1);
  }
}

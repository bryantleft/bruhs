/**
 * Which characters an extended font file is for: the `unicode-range` of its `@font-face` rule.
 */
import { codePoints } from "./font-file.ts";

/**
 * A character a browser can draw as a color emoji: by default, as the star is, or when a selector follows it, as the
 * warning sign usually is written.
 */
const canBeEmoji = (codePoint: number): boolean => /\p{Emoji}/u.test(String.fromCodePoint(codePoint));

const hex = (codePoint: number): string => codePoint.toString(16).toUpperCase();

/**
 * Each run of characters the extended file has and the core file lacks, as CSS writes a range, in ascending order.
 *
 * Two rules shape it. It is exact: no run crosses a character outside the set, because a browser fetches the file for
 * any character in its range, whether the file has it or not. And it leaves out every character that can be an emoji.
 * The extended file has one-color drawings of some. For an emoji by default, a browser would use the drawing in place
 * of the emoji. For one that is an emoji only with a selector after it, a browser fetches the file and then draws the
 * system's emoji all the same, so the page would pay for a file it shows nothing from.
 */
export function extendedRange(core: string, extended: string): string[] {
  const had = new Set(codePoints(core));
  const added = codePoints(extended).filter((codePoint) => !had.has(codePoint) && !canBeEmoji(codePoint));
  const ranges: string[] = [];
  for (let i = 0; i < added.length; ) {
    let last = i;
    while (last + 1 < added.length && added[last + 1] === added[last] + 1) last += 1;
    ranges.push(last === i ? `U+${hex(added[i])}` : `U+${hex(added[i])}-${hex(added[last])}`);
    i = last + 1;
  }
  return ranges;
}

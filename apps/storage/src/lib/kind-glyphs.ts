/**
 * Each file kind's glyph: the cue that doesn't need colour, which the disk map draws on file blocks, and By kind beside
 * each kind, while macOS's Differentiate Without Color is on, so one glyph means one kind in both places. Each is
 * one of the theme's core icons (packages/ui/AGENTS.md, section 11), in the bold cut its class draws at 16. The fill
 * cut would be heavier on a block, but in it code, image, film strip and binary are four filled rectangles with small
 * cut-outs, which read as one at the 14 px a block has for a glyph. The drawings are Phosphor's, and Pith.app carries
 * their licence in ThirdPartyNotices.txt.
 */

import {
  archive,
  binary,
  code,
  type Drawing,
  fileText,
  filmStrip,
  icon,
  image,
  musicNotes,
  question,
} from "@bruhs/theme/icons";
import type { Category } from "./format.ts";

/** A kind's glyph: paths to fill on a square grid `box` units wide. */
export const KIND_GLYPHS: Readonly<Record<Category, Drawing>> = {
  code: icon(code),
  image: icon(image),
  video: icon(filmStrip),
  audio: icon(musicNotes),
  document: icon(fileText),
  archive: icon(archive),
  binary: icon(binary),
  other: icon(question),
};

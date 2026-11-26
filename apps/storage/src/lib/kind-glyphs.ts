/**
 * Each file kind's glyph: the cue that doesn't need colour, which the disk map draws on file blocks, and By kind beside
 * each kind, while macOS's Differentiate Without Color is on, so one glyph means one kind in both places. Each is
 * one of the theme's core icons (packages/ui/AGENTS.md, section 11), as its class draws it at 16: Bruhs' own drawing,
 * each with an outline of its own at the 14 px a block has for a glyph, which the theme holds with a measured test.
 * The fill cut would be heavier on a block, but it is Phosphor's, and in it code, image, film strip and binary are
 * four filled rectangles with small cut-outs, which read as one at that size. An icon brings its fill cut with it, so
 * Pith.app still carries Phosphor's licence in ThirdPartyNotices.txt.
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

/**
 * Each file kind's glyph: the cue that doesn't need colour, which the disk map draws on file blocks, and By kind beside
 * each kind, while macOS's Differentiate Without Color is on, so one glyph means one kind in both places. Each is one
 * of the theme's core icons in its fill cut (packages/ui/AGENTS.md, section 11), which holds its shape at the 14 px a
 * block has for it. The drawings are Phosphor's, and Pith.app carries their licence in ThirdPartyNotices.txt.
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
  code: icon(code, { fill: true }),
  image: icon(image, { fill: true }),
  video: icon(filmStrip, { fill: true }),
  audio: icon(musicNotes, { fill: true }),
  document: icon(fileText, { fill: true }),
  archive: icon(archive, { fill: true }),
  binary: icon(binary, { fill: true }),
  other: icon(question, { fill: true }),
};

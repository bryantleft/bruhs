/**
 * The stand-in fonts: what shows for the moment before Monaspace has loaded.
 *
 * Monaspace is wider than the monospace fonts systems carry, so text set in one of those breaks its lines again when
 * Monaspace arrives. Each font below is declared as a face of its own that points at the local font and resizes it to
 * Monaspace's width and line height, so nothing moves on arrival. Safari takes the width and ignores the heights:
 * there the lines hold and the text shifts by a pixel.
 */

/** Monaspace's measurements in its own units. All five families share them, and tests/type.test.ts holds them to the files. */
export const MONASPACE = { unitsPerEm: 2000, advance: 1240, ascent: 1565, descent: 435, lineGap: 400 } as const;

export interface LocalFace {
  /** The font's full name, then its PostScript name. A family name alone matches nothing in Chrome. */
  readonly local: readonly [string, string];
  readonly weight: 400 | 700;
  readonly style: "normal" | "italic";
}

export interface LocalFont {
  readonly name: string;
  readonly unitsPerEm: number;
  /** How far any character moves the pen, in the font's units. Every font here has one width. */
  readonly advance: number;
  /** The file these numbers and names were read from. */
  readonly source: string;
  readonly faces: readonly LocalFace[];
}

const pair = (regular: [string, string], bold: [string, string]): LocalFace[] => [
  { local: regular, weight: 400, style: "normal" },
  { local: bold, weight: 700, style: "normal" },
];

/**
 * In the order a stack tries them: each system's own monospace first, and Courier New last, since it is on nearly
 * every Windows and Mac. Each was read from the font's own file.
 */
export const LOCAL_FONTS: readonly LocalFont[] = [
  {
    name: "Menlo",
    unitsPerEm: 2048,
    advance: 1233,
    source: "macOS and iOS, /System/Library/Fonts/Menlo.ttc",
    faces: [
      ...pair(["Menlo Regular", "Menlo-Regular"], ["Menlo Bold", "Menlo-Bold"]),
      { local: ["Menlo Italic", "Menlo-Italic"], weight: 400, style: "italic" },
      { local: ["Menlo Bold Italic", "Menlo-BoldItalic"], weight: 700, style: "italic" },
    ],
  },
  {
    name: "Cascadia Mono",
    unitsPerEm: 2048,
    advance: 1200,
    source: "Windows 11, microsoft/cascadia-code v2407.24, ttf/CascadiaMono.ttf",
    faces: pair(["Cascadia Mono Regular", "CascadiaMono-Regular"], ["Cascadia Mono Bold", "CascadiaMono-Bold"]),
  },
  {
    name: "Consolas",
    unitsPerEm: 2048,
    advance: 1126,
    source: "Windows, Consolas 5.32 as Microsoft Office installs it, Consola.ttf",
    faces: [
      // The regular face's full name and PostScript name are the same word.
      ...pair(["Consolas", "Consolas"], ["Consolas Bold", "Consolas-Bold"]),
      { local: ["Consolas Italic", "Consolas-Italic"], weight: 400, style: "italic" },
      { local: ["Consolas Bold Italic", "Consolas-BoldItalic"], weight: 700, style: "italic" },
    ],
  },
  {
    name: "DejaVu Sans Mono",
    unitsPerEm: 2048,
    advance: 1233,
    source: "Linux, dejavu-fonts 2.37, ttf/DejaVuSansMono.ttf",
    faces: pair(["DejaVu Sans Mono", "DejaVuSansMono"], ["DejaVu Sans Mono Bold", "DejaVuSansMono-Bold"]),
  },
  {
    name: "Liberation Mono",
    unitsPerEm: 2048,
    advance: 1229,
    source: "Linux, liberation-fonts 2.1.5, LiberationMono-Regular.ttf",
    faces: pair(["Liberation Mono", "LiberationMono"], ["Liberation Mono Bold", "LiberationMono-Bold"]),
  },
  {
    name: "Droid Sans Mono",
    unitsPerEm: 2048,
    advance: 1229,
    source: "Android, platform/frameworks/base data/fonts/DroidSansMono.ttf",
    faces: [{ local: ["Droid Sans Mono", "DroidSansMono"], weight: 400, style: "normal" }],
  },
  {
    name: "Courier New",
    unitsPerEm: 2048,
    advance: 1229,
    source: "Windows and macOS, Courier New.ttf",
    faces: pair(["Courier New", "CourierNewPSMT"], ["Courier New Bold", "CourierNewPS-BoldMT"]),
  },
];

export interface Fit {
  readonly sizeAdjust: string;
  readonly ascentOverride: string;
  readonly descentOverride: string;
  readonly lineGapOverride: string;
}

const percent = (fraction: number): string => `${(Math.round(fraction * 10000) / 100).toFixed(2)}%`;

/**
 * The four descriptors that give a local font Monaspace's measurements. The size adjustment makes a character as wide.
 * A browser multiplies each override by the size adjustment, so each is Monaspace's own measurement divided by the
 * adjustment as written, rounding included.
 */
export function fitted(font: LocalFont): Fit {
  const sizeAdjust = percent(MONASPACE.advance / MONASPACE.unitsPerEm / (font.advance / font.unitsPerEm));
  const scale = Number.parseFloat(sizeAdjust) / 100;
  const override = (units: number): string => percent(units / MONASPACE.unitsPerEm / scale);
  return { sizeAdjust, ascentOverride: override(MONASPACE.ascent), descentOverride: override(MONASPACE.descent), lineGapOverride: override(MONASPACE.lineGap) };
}

/** The CSS family a local font is declared under. */
export const fallbackFamily = (font: LocalFont): string => `Monaspace Fallback ${font.name}`;

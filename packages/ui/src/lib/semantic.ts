/**
 * Semantic colour roles: what a colour is for, with a palette token for each appearance, so the fruit scales stay the
 * single source of colour. The web theme's role variables (`src/styles/roles.css`) and the native apps' Swift tokens
 * (`bruhs-theme-swift`) are both written from this table.
 */

export type TokenRef = string | { readonly token: string; readonly alpha: number };

/** Two tokens mixed in OKLab: `weight` 0 is the first, 1 the second. For a tone the scales have no step for. */
export interface MixRef {
  readonly mix: readonly [string, string];
  readonly weight: number;
}

export type RoleValue = TokenRef | MixRef;

export interface Role {
  readonly dark: RoleValue;
  readonly light: RoleValue;
  /** Used when the user turns on Increase Contrast. Falls back to the plain variant. */
  readonly darkHighContrast?: RoleValue;
  readonly lightHighContrast?: RoleValue;
  /** A variable for the component classes only: no utility. */
  readonly internal?: true;
}

export const APPEARANCES = ["dark", "light", "darkHighContrast", "lightHighContrast"] as const;
export type Appearance = (typeof APPEARANCES)[number];

export const semanticColors = {
  // Surfaces
  /** A window's or panel's background, under its toolbar and content: the web theme's page canvas. */
  canvas: { dark: "longan-950", light: "longan-50" },
  /** A side panel beside the content, such as an inspector: the web theme's `surface-panel`. */
  surface: { dark: "longan-900", light: "longan-100" },
  /** A card. In light every raised surface shares the lightest tone and is told apart by its ring. */
  surfaceCard: { dark: "longan-800", light: "rambutan-50" },
  /** Menus, popovers and tooltips: one step up from a card, where the longan scale has no step of its own. */
  surfaceFloating: { dark: { mix: ["longan-800", "longan-700"], weight: 0.1 }, light: "rambutan-50" },
  surfaceModal: { dark: "longan-800", light: "rambutan-50" },
  /** A recessed area on the canvas, such as a folder on the disk map: the web theme's `surface-well`. */
  well: { dark: { token: "longan-900", alpha: 0.6 }, light: { token: "longan-100", alpha: 0.55 } },
  /** What dims the page behind a dialog. */
  scrim: { dark: { token: "longan-950", alpha: 0.7 }, light: { token: "longan-950", alpha: 0.4 } },
  /** The raised part of a control, such as the selected segment. */
  controlRaised: { dark: "longan-700", light: "rambutan-50", internal: true },

  // Text
  text: { dark: "rambutan-100", light: "longan-950" },
  textSecondary: { dark: "rambutan-400", light: "longan-800", darkHighContrast: "rambutan-300", lightHighContrast: "longan-900" },
  /** Small type too, so it keeps the HIG's 4.5:1 for text under 18 pt on both backgrounds. */
  textTertiary: { dark: "rambutan-500", light: "longan-700", darkHighContrast: "rambutan-400", lightHighContrast: "longan-800" },

  // Lines and neutral fills
  /** The ink rings are mixed from, at the strengths in `ringStrengths`. */
  ring: { dark: "rambutan-100", light: "longan-950", internal: true },
  hairline: {
    dark: { token: "rambutan-100", alpha: 0.1 },
    light: { token: "longan-950", alpha: 0.1 },
    darkHighContrast: { token: "rambutan-100", alpha: 0.25 },
    lightHighContrast: { token: "longan-950", alpha: 0.25 },
  },
  /** Fields, tracks and inline code. */
  fill: { dark: { token: "rambutan-100", alpha: 0.05 }, light: { token: "longan-950", alpha: 0.04 } },
  /** Hovered and highlighted rows, and the hover of quiet buttons. An overlay, so it shows on any surface. */
  fillHover: {
    dark: { token: "rambutan-100", alpha: 0.1 },
    light: { token: "longan-950", alpha: 0.1 },
    darkHighContrast: { token: "rambutan-100", alpha: 0.2 },
    lightHighContrast: { token: "longan-950", alpha: 0.25 },
  },

  // Accent
  /** Lines, marks and text links in the brand colour. */
  accent: { dark: "persimmon-400", light: "persimmon-700", darkHighContrast: "persimmon-300", lightHighContrast: "persimmon-800" },
  /** Filled primary controls, with `onAccentFill` for their labels. */
  accentFill: { dark: "persimmon-500", light: "persimmon-500" },
  accentFillHover: { dark: "persimmon-400", light: "persimmon-400", internal: true },
  /** Halfway to persimmon-600, where the label still reads at 4.5:1. */
  accentFillActive: { dark: { mix: ["persimmon-500", "persimmon-600"], weight: 0.5 }, light: { mix: ["persimmon-500", "persimmon-600"], weight: 0.5 }, internal: true },
  onAccentFill: { dark: "longan-950", light: "longan-950" },
  accentSoft: { dark: { token: "persimmon-500", alpha: 0.16 }, light: { token: "persimmon-500", alpha: 0.14 } },
  /** Stronger with increased contrast, as every fill that shows a state is. */
  accentSoftHover: {
    dark: { token: "persimmon-500", alpha: 0.25 },
    light: { token: "persimmon-500", alpha: 0.22 },
    darkHighContrast: { token: "persimmon-500", alpha: 0.34 },
    lightHighContrast: { token: "persimmon-500", alpha: 0.34 },
    internal: true,
  },
  /**
   * Further from its fill with increased contrast, where the hover fill is stronger. In light it goes to the end of
   * the scale: a step short, a hovered soft button inside a hovered row is 4.38:1.
   */
  accentSoftText: { dark: "persimmon-200", light: "persimmon-800", darkHighContrast: "persimmon-100", lightHighContrast: "persimmon-950" },
  selection: {
    dark: { token: "persimmon-500", alpha: 0.24 },
    light: { token: "persimmon-500", alpha: 0.18 },
    darkHighContrast: { token: "persimmon-500", alpha: 0.4 },
    lightHighContrast: { token: "persimmon-500", alpha: 0.34 },
  },
  chartFill: { dark: { token: "persimmon-500", alpha: 0.16 }, light: { token: "persimmon-500", alpha: 0.14 } },

  // Danger and status
  /** Filled destructive controls, with `onDangerFill` for their labels. */
  dangerFill: { dark: "lychee-600", light: "lychee-600" },
  /** Lighter in dark only as far as the label still reads at 4.5:1; darker in light. */
  dangerFillHover: { dark: { mix: ["lychee-600", "lychee-500"], weight: 0.6 }, light: "lychee-700", internal: true },
  onDangerFill: { dark: "lychee-50", light: "lychee-50" },
  dangerSoft: { dark: { token: "lychee-500", alpha: 0.16 }, light: { token: "lychee-500", alpha: 0.12 } },
  dangerSoftHover: {
    dark: { token: "lychee-500", alpha: 0.25 },
    light: { token: "lychee-500", alpha: 0.2 },
    darkHighContrast: { token: "lychee-500", alpha: 0.34 },
    lightHighContrast: { token: "lychee-500", alpha: 0.34 },
    internal: true,
  },
  dangerSoftText: { dark: "lychee-200", light: "lychee-800", darkHighContrast: "lychee-100", lightHighContrast: "lychee-900" },
  statusNormal: { dark: "pandan-400", light: "pandan-700", darkHighContrast: "pandan-300", lightHighContrast: "pandan-800" },
  statusWarning: { dark: "durian-400", light: "durian-800", darkHighContrast: "durian-300", lightHighContrast: "durian-900" },
  statusCritical: { dark: "lychee-400", light: "lychee-700", darkHighContrast: "lychee-300", lightHighContrast: "lychee-800" },

  // Scroll bars. Raised surfaces point the first pair at the second.
  /**
   * A scroll bar's thumb, on no track: the web theme's thin scrollbar, with a light variant. 3:1 is WCAG's
   * contrast for parts of a control; `longan-500`, the lighter step, falls short of it on `surface`.
   */
  scrollbar: { dark: "longan-600", light: "longan-600", darkHighContrast: "longan-500", lightHighContrast: "longan-700" },
  /** The thumb while the pointer is over its scroll area or it's being dragged. */
  scrollbarHover: { dark: "longan-500", light: "longan-700", darkHighContrast: "longan-400", lightHighContrast: "longan-800" },
  /** The thumb on a card, a menu or a dialog, where the plain one falls under 3:1 in dark. */
  scrollbarRaised: { dark: "longan-500", light: "longan-600", darkHighContrast: "longan-400", lightHighContrast: "longan-700", internal: true },
  scrollbarRaisedHover: { dark: "longan-400", light: "longan-700", darkHighContrast: "longan-300", lightHighContrast: "longan-800", internal: true },

  // Brand texture
  /** Unlit dots: dotted rules and the braille meter. */
  dot: { dark: "longan-700", light: "longan-300", internal: true },
  meterLeft: { dark: "dragonfruit-400", light: "dragonfruit-600", internal: true },
  meterRight: { dark: "pandan-400", light: "pandan-700", internal: true },
} as const satisfies Record<string, Role>;

export type SemanticColor = keyof typeof semanticColors;

/** Every opaque surface text can sit on, from the page up. */
export const surfaceRoles = ["canvas", "surface", "surfaceCard", "surfaceFloating", "surfaceModal"] as const satisfies readonly SemanticColor[];

/** Ring strengths, as percentages of `ring`. Increased contrast multiplies each. */
export const ringStrengths = { percents: [5, 10, 15, 20], highContrast: 2.5 } as const;

/** One pair `verify-tokens` holds to a contrast floor, in every appearance. */
export interface ContrastCheck {
  /** The text or mark. */
  readonly ink: SemanticColor;
  /** A fill the ink sits on, painted over the surface. Null when it sits on the surface itself. */
  readonly on: SemanticColor | null;
  /** The surfaces under it. */
  readonly surfaces: readonly SemanticColor[];
  /** 4.5 for text, 3 for marks and scroll thumbs. */
  readonly min: 4.5 | 3;
}

const pairs = (inks: readonly SemanticColor[], on: readonly (SemanticColor | null)[], surfaces: readonly SemanticColor[], min: 4.5 | 3): ContrastCheck[] =>
  inks.flatMap((ink) => on.map((fill) => ({ ink, on: fill, surfaces, min })));

/**
 * 96 pairs. Tertiary text is held on resting surfaces and in fields, not on hovered or selected rows: put secondary
 * text there at most.
 */
export const contrastChecks: readonly ContrastCheck[] = [
  ...pairs(["text", "textSecondary", "textTertiary"], [null], surfaceRoles, 4.5),
  ...pairs(["accent", "statusNormal", "statusWarning"], [null], surfaceRoles, 3),
  // The critical colour is text as well as a mark: an error under a field, a destructive menu row at rest.
  ...pairs(["statusCritical"], [null], surfaceRoles, 4.5),
  ...pairs(["text", "textSecondary"], ["fillHover", "selection"], surfaceRoles, 4.5),
  ...pairs(["textTertiary"], ["fill"], surfaceRoles, 4.5),
  ...pairs(["accentSoftText"], ["accentSoft", "accentSoftHover"], surfaceRoles, 4.5),
  ...pairs(["dangerSoftText"], ["dangerSoft", "dangerSoftHover"], surfaceRoles, 4.5),
  ...pairs(["onAccentFill"], ["accentFill", "accentFillHover", "accentFillActive"], ["canvas"], 4.5),
  ...pairs(["onDangerFill"], ["dangerFill", "dangerFillHover"], ["canvas"], 4.5),
  ...pairs(["text"], ["controlRaised"], ["canvas"], 4.5),
  ...pairs(["scrollbar", "scrollbarHover"], [null], ["canvas", "surface"], 3),
  ...pairs(["scrollbarRaised", "scrollbarRaisedHover"], [null], ["surfaceCard", "surfaceFloating", "surfaceModal"], 3),
];

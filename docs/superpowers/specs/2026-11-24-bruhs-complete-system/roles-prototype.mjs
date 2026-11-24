// Prototype of the role table for project 1 (colour roles and light mode), kept as a record of the values that
// pass every contrast check. Not used by the package: the real table lives in packages/ui/src/lib/semantic.ts.
//
// A value is a palette token, a token at an alpha, or a mix of two tokens in OKLab.
const a = (token, alpha) => ({ token, alpha });
const mix = (from, to, weight) => ({ mix: [from, to], weight });

export const roles = {
  // Surfaces
  canvas: { dark: "longan-950", light: "longan-50" },
  surface: { dark: "longan-900", light: "longan-100" },
  surfaceCard: { dark: "longan-800", light: "rambutan-50" },
  surfaceFloating: { dark: mix("longan-800", "longan-700", 0.12), light: "rambutan-50" },
  surfaceModal: { dark: "longan-800", light: "rambutan-50" },
  well: { dark: a("longan-900", 0.6), light: a("longan-100", 0.55) },
  scrim: { dark: a("longan-950", 0.7), light: a("longan-950", 0.4) },
  controlRaised: { dark: "longan-700", light: "rambutan-50", internal: true },

  // Text
  text: { dark: "rambutan-100", light: "longan-950" },
  textSecondary: { dark: "rambutan-400", light: "longan-800", darkHighContrast: "rambutan-300", lightHighContrast: "longan-900" },
  textTertiary: { dark: "rambutan-500", light: "longan-700", darkHighContrast: "rambutan-400", lightHighContrast: "longan-800" },

  // Lines and neutral fills
  ring: { dark: "rambutan-100", light: "longan-950", internal: true },
  hairline: { dark: a("rambutan-100", 0.1), light: a("longan-950", 0.1), darkHighContrast: a("rambutan-100", 0.25), lightHighContrast: a("longan-950", 0.25) },
  fill: { dark: a("rambutan-100", 0.05), light: a("longan-950", 0.04) },
  fillHover: { dark: a("rambutan-100", 0.1), light: a("longan-950", 0.1), darkHighContrast: a("rambutan-100", 0.25), lightHighContrast: a("longan-950", 0.25) },

  // Accent
  accent: { dark: "persimmon-400", light: "persimmon-700", darkHighContrast: "persimmon-300", lightHighContrast: "persimmon-800" },
  accentFill: { dark: "persimmon-500", light: "persimmon-500" },
  accentFillHover: { dark: "persimmon-400", light: "persimmon-400", internal: true },
  accentFillActive: { dark: mix("persimmon-500", "persimmon-600", 0.5), light: mix("persimmon-500", "persimmon-600", 0.5), internal: true },
  onAccentFill: { dark: "longan-950", light: "longan-950" },
  accentSoft: { dark: a("persimmon-500", 0.16), light: a("persimmon-500", 0.14) },
  accentSoftHover: { dark: a("persimmon-500", 0.25), light: a("persimmon-500", 0.22), internal: true },
  accentSoftText: { dark: "persimmon-200", light: "persimmon-800" },
  selection: { dark: a("persimmon-500", 0.24), light: a("persimmon-500", 0.18), darkHighContrast: a("persimmon-500", 0.4), lightHighContrast: a("persimmon-500", 0.34) },
  chartFill: { dark: a("persimmon-500", 0.16), light: a("persimmon-500", 0.14) },

  // Danger and status
  dangerFill: { dark: "lychee-600", light: "lychee-600" },
  dangerFillHover: { dark: mix("lychee-600", "lychee-500", 0.6), light: "lychee-700", internal: true },
  onDangerFill: { dark: "lychee-50", light: "lychee-50" },
  dangerSoft: { dark: a("lychee-500", 0.16), light: a("lychee-500", 0.12) },
  dangerSoftHover: { dark: a("lychee-500", 0.25), light: a("lychee-500", 0.2), internal: true },
  dangerSoftText: { dark: "lychee-200", light: "lychee-800" },
  statusNormal: { dark: "pandan-400", light: "pandan-700", darkHighContrast: "pandan-300", lightHighContrast: "pandan-800" },
  statusWarning: { dark: "durian-400", light: "durian-800", darkHighContrast: "durian-300", lightHighContrast: "durian-900" },
  statusCritical: { dark: "lychee-400", light: "lychee-700", darkHighContrast: "lychee-300", lightHighContrast: "lychee-800" },

  // Scroll bars. Raised surfaces point the first pair at the second.
  scrollbar: { dark: "longan-600", light: "longan-600", darkHighContrast: "longan-500", lightHighContrast: "longan-700" },
  scrollbarHover: { dark: "longan-500", light: "longan-700", darkHighContrast: "longan-400", lightHighContrast: "longan-800" },
  scrollbarRaised: { dark: "longan-500", light: "longan-600", darkHighContrast: "longan-400", lightHighContrast: "longan-700", internal: true },
  scrollbarRaisedHover: { dark: "longan-400", light: "longan-700", darkHighContrast: "longan-300", lightHighContrast: "longan-800", internal: true },

  // Brand texture
  dot: { dark: "longan-700", light: "longan-300", internal: true },
  meterLeft: { dark: "dragonfruit-400", light: "dragonfruit-600", internal: true },
  meterRight: { dark: "pandan-400", light: "pandan-700", internal: true },
};

const kebab = (name) => name.replace(/[A-Z]/g, (ch) => `-${ch.toLowerCase()}`);
const pct = (n) => `${Number((n * 100).toFixed(2))}%`;

function css(ref) {
  if (typeof ref === "string") return `var(--color-${ref})`;
  if ("mix" in ref) return `color-mix(in oklab, var(--color-${ref.mix[0]}) ${pct(1 - ref.weight)}, var(--color-${ref.mix[1]}))`;
  return `color-mix(in oklab, var(--color-${ref.token}) ${pct(ref.alpha)}, transparent)`;
}

function block(variant, onlyOverrides = false) {
  const base = variant.startsWith("dark") ? "dark" : "light";
  return Object.entries(roles)
    .filter(([, spec]) => (onlyOverrides ? variant in spec : true))
    .map(([name, spec]) => `--role-${kebab(name)}: ${css(spec[variant] ?? spec[base])};`)
    .join(" ");
}

// Text roles read badly as utilities ("text-text"), so they are exposed as fg.
const utility = (name) => kebab(name).replace(/^text(-|$)/, "fg$1");

export function emit() {
  const D = `:root, [data-theme="dark"]`;
  const L = `[data-theme="light"]`;
  const S = `[data-theme="system"]`;
  return `/* Generated from the role table. Prototype. */
@layer base {
  ${D} { color-scheme: dark; --ring-boost: 1; ${block("dark")} }
  ${L} { color-scheme: light; ${block("light")} }
  ${S} { color-scheme: light dark; }
  @media (prefers-color-scheme: light) { ${S} { ${block("light")} } }

  @media (prefers-contrast: more) {
    ${D} { --ring-boost: 2.5; ${block("darkHighContrast", true)} }
    ${L} { ${block("lightHighContrast", true)} }
  }
  @media (prefers-contrast: more) and (prefers-color-scheme: light) { ${S} { ${block("lightHighContrast", true)} } }

  :root[data-contrast="more"], [data-theme="dark"][data-contrast="more"], :root[data-contrast="more"] [data-theme="dark"] { --ring-boost: 2.5; ${block("darkHighContrast", true)} }
  [data-theme="light"][data-contrast="more"], :root[data-contrast="more"] [data-theme="light"] { --ring-boost: 2.5; ${block("lightHighContrast", true)} }
  @media (prefers-color-scheme: light) { ${S}[data-contrast="more"], :root[data-contrast="more"] ${S} { --ring-boost: 2.5; ${block("lightHighContrast", true)} } }
}

@theme inline {
  ${Object.entries(roles).filter(([, spec]) => !spec.internal).map(([name]) => `--color-${utility(name)}: var(--role-${kebab(name)});`).join("\n  ")}
}
`;
}

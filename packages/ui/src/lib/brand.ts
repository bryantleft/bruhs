/**
 * The Bruh as files: favicons, app icons, a manifest and logo files, drawn from its geometry (`logo.ts`) and the
 * token file's colors. Plain string building with no dependencies, so a page, a build script and Pith's icon script
 * all draw the same face. `bruhs-theme-brand` renders these to PNG and writes them into an app.
 */
import { type BruhVariant, bruhGeometry } from "./logo.ts";
import tokens from "./tokens.json" with { type: "json" };

export type Cut = "large" | "small";

export interface Ellipse {
  readonly cx: number;
  readonly cy: number;
  readonly rx: number;
  readonly ry: number;
  readonly fill: string;
}

export interface BruhColors {
  readonly base: string;
  readonly eye: string;
  readonly mouth: string;
}

const hexOf = (name: string): string => {
  const found = (tokens.colors as Record<string, { hex: string } | undefined>)[name]?.hex;
  if (!found) throw new Error(`The token file has no color named ${name}.`);
  return found;
};

/** The Bruh's own colors, and the ground an app icon sets it on, from the token file. */
export const brandColors = {
  base: hexOf("bruh-base"),
  eye: hexOf("bruh-eye"),
  mouth: hexOf("bruh-mouth"),
  ground: hexOf("longan-950"),
} as const;

/**
 * The two cuts, in the units of the Bruh's 600-wide face. The large cut is the logo as drawn. At 64px and under its
 * features are under a pixel tall, so the small cut doubles their height and widens the eyes a little: at 16px they
 * still show, and they stay slits.
 */
export const CUTS = {
  large: { eyeRx: bruhGeometry.eye.rx, mouthRx: bruhGeometry.mouth.rx, ry: bruhGeometry.eye.ry },
  small: { eyeRx: 44, mouthRx: 120, ry: 20 },
} as const;

const round = (n: number): number => Number(n.toFixed(2));

export interface FeatureOptions {
  readonly variant?: BruhVariant;
  readonly cut?: Cut;
  /** A feature height of the caller's own, in face units, in place of the cut's. Pith's icon draws 14. */
  readonly ry?: number;
  readonly colors?: BruhColors;
}

/** The two eyes and the mouth of a Bruh centred at `cx`, `cy` with the given radius. */
export function bruhFeatures(cx: number, cy: number, radius: number, { variant = "original", cut = "large", ry, colors = brandColors }: FeatureOptions = {}): Ellipse[] {
  const { base, faces } = bruhGeometry;
  const sizes = CUTS[cut];
  const k = radius / base.r;
  const at = (point: { x: number; y: number }) => ({ cx: round(cx + (point.x - base.cx) * k), cy: round(cy + (point.y - base.cy) * k) });
  const face = faces[variant];
  const height = round((ry ?? sizes.ry) * k);
  return [
    { ...at(face.leftEye), rx: round(sizes.eyeRx * k), ry: height, fill: colors.eye },
    { ...at(face.rightEye), rx: round(sizes.eyeRx * k), ry: height, fill: colors.eye },
    { ...at(face.mouth), rx: round(sizes.mouthRx * k), ry: height, fill: colors.mouth },
  ];
}

const ellipse = (e: Ellipse): string => `<ellipse cx="${e.cx}" cy="${e.cy}" rx="${e.rx}" ry="${e.ry}" fill="${e.fill}"/>`;

export interface BruhOptions {
  readonly variant?: BruhVariant;
  readonly cut?: Cut;
  readonly colors?: BruhColors;
}

/** The Bruh as an SVG document on its own 600 by 600 box, with nothing around it. */
export function bruhSvg({ variant = "original", cut = "large", colors = brandColors }: BruhOptions = {}): string {
  const { base, viewBox } = bruhGeometry;
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">`,
    `  <circle cx="${base.cx}" cy="${base.cy}" r="${base.r}" fill="${colors.base}"/>`,
    ...bruhFeatures(base.cx, base.cy, base.r, { variant, cut, colors }).map((e) => `  ${ellipse(e)}`),
    "</svg>",
    "",
  ].join("\n");
}

/**
 * The app icon: the Bruh on the darkest longan, its diameter 62.5% of the side. That keeps it inside the circle of 80%
 * that a maskable icon may be cut to, and clear of the corners a phone rounds off. It is drawn at 180px and over, so
 * it takes the large cut.
 */
export function appIconSvg(size: number): string {
  const middle = size / 2;
  const radius = round(size * 0.3125);
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">`,
    `  <rect width="${size}" height="${size}" fill="${brandColors.ground}"/>`,
    `  <circle cx="${middle}" cy="${middle}" r="${radius}" fill="${brandColors.base}"/>`,
    ...bruhFeatures(middle, middle, radius).map((e) => `  ${ellipse(e)}`),
    "</svg>",
    "",
  ].join("\n");
}

/** A web app manifest: the app's name, its icons for any use and for a mask, and the ground around them. */
export function webManifest({ name, shortName = name }: { readonly name: string; readonly shortName?: string }): string {
  const manifest = {
    name,
    short_name: shortName,
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    theme_color: brandColors.ground,
    background_color: brandColors.ground,
  };
  return `${JSON.stringify(manifest, null, 2)}\n`;
}

/** An ICO file that holds each PNG as it is: a 6-byte header, a 16-byte entry per image, then the images. */
export function icoOf(images: readonly { readonly size: number; readonly data: Uint8Array }[]): Uint8Array {
  const header = 6 + 16 * images.length;
  const out = new Uint8Array(header + images.reduce((sum, image) => sum + image.data.length, 0));
  const view = new DataView(out.buffer);
  view.setUint16(0, 0, true);
  view.setUint16(2, 1, true);
  view.setUint16(4, images.length, true);
  let offset = header;
  images.forEach((image, at) => {
    const entry = 6 + 16 * at;
    // A side of 256 is written as 0: the field is one byte.
    out[entry] = image.size >= 256 ? 0 : image.size;
    out[entry + 1] = image.size >= 256 ? 0 : image.size;
    view.setUint16(entry + 4, 1, true);
    view.setUint16(entry + 6, 32, true);
    view.setUint32(entry + 8, image.data.length, true);
    view.setUint32(entry + 12, offset, true);
    out.set(image.data, offset);
    offset += image.data.length;
  });
  return out;
}

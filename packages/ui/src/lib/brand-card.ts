/**
 * A card for a shared link: a 1200 by 630 PNG with the Bruh, a name and a line, and a band of color along the foot.
 * Drawn at build time with no browser. The design site draws one for each page with it, and `bruhs-theme-brand`
 * draws one for an app. It needs `satori` and `@resvg/resvg-js`, which the package names as optional peers.
 */
import { Resvg } from "@resvg/resvg-js";
import satori from "satori";

export const CARD = { width: 1200, height: 630 } as const;

export interface CardInput {
  readonly name: string;
  readonly line: string;
  /** Above the name: the page's group, or nothing. */
  readonly group: string;
  /** The band along the foot, as hex colors from left to right. */
  readonly strip: readonly string[];
  /** The palette the card is drawn in, as hex. */
  readonly colors: { readonly canvas: string; readonly text: string; readonly secondary: string; readonly tertiary: string };
  /** The Bruh as an SVG document. */
  readonly bruh: string;
}

export interface CardFonts {
  /** For the name. */
  readonly krypton: Buffer;
  /** For everything else. */
  readonly neon: Buffer;
}

type Style = Record<string, string | number>;
const box = (style: Style, children: unknown = []) => ({ type: "div", props: { style: { display: "flex", ...style }, children } });

/** The card as the SVG it is rendered from: satori lays the words out and turns them into outlines. */
export async function cardSvg(input: CardInput, fonts: CardFonts): Promise<string> {
  const { colors } = input;
  const tree = box({ width: CARD.width, height: CARD.height, flexDirection: "column", backgroundColor: colors.canvas, fontFamily: "Neon" }, [
    box({ flexDirection: "column", flexGrow: 1, padding: "64px 72px 0" }, [
      box({ alignItems: "center", gap: 20 }, [
        { type: "img", props: { src: `data:image/svg+xml;base64,${Buffer.from(input.bruh).toString("base64")}`, width: 72, height: 72 } },
        box({ fontFamily: "Krypton", fontSize: 40, color: colors.text }, "Bruhs"),
      ]),
      box({ flexDirection: "column", flexGrow: 1, justifyContent: "center" }, [
        box({ fontSize: 28, color: colors.tertiary }, input.group),
        // A long name steps down a size so it stays on one line.
        box({ fontFamily: "Krypton", fontSize: input.name.length > 12 ? 88 : 120, lineHeight: 1.1, letterSpacing: -3, color: colors.text }, input.name),
        box({ fontSize: 36, lineHeight: 1.4, color: colors.secondary, marginTop: 12, maxWidth: 1000 }, input.line),
      ]),
    ]),
    box({ height: 96 }, input.strip.map((color) => box({ flexGrow: 1, backgroundColor: color }))),
  ]);
  return satori(tree as Parameters<typeof satori>[0], {
    ...CARD,
    fonts: [
      { name: "Krypton", data: fonts.krypton, weight: 400, style: "normal" },
      { name: "Neon", data: fonts.neon, weight: 400, style: "normal" },
    ],
  });
}

/** The card as a PNG. */
export async function renderCard(input: CardInput, fonts: CardFonts): Promise<Uint8Array> {
  return new Resvg(await cardSvg(input, fonts), { fitTo: { mode: "width", value: CARD.width } }).render().asPng();
}

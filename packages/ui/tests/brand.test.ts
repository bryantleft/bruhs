import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";
import { appIconSvg, brandColors, bruhFeatures, bruhSvg, CUTS, icoOf, webManifest } from "../src/lib/brand.ts";
import { bruhGeometry } from "../src/lib/logo.ts";

const tokens = JSON.parse(readFileSync(new URL("../src/lib/tokens.json", import.meta.url), "utf8"));
const hexOf = (name: string): string => tokens.colors[name].hex;
const ellipses = (svg: string) => [...svg.matchAll(/<ellipse cx="([\d.]+)" cy="([\d.]+)" rx="([\d.]+)" ry="([\d.]+)" fill="(#[0-9a-f]{6})"\/>/g)].map((m) => ({ cx: +m[1], cy: +m[2], rx: +m[3], ry: +m[4], fill: m[5] }));

describe("the brand's colors", () => {
  test("are the token file's, by name", () => {
    assert.deepEqual(brandColors, { base: hexOf("bruh-base"), eye: hexOf("bruh-eye"), mouth: hexOf("bruh-mouth"), ground: hexOf("longan-950") });
  });
});

describe("the Bruh", () => {
  test("in the large cut is the logo as drawn, at its own size", () => {
    const svg = bruhSvg();
    assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 600 600">/);
    assert.match(svg, new RegExp(`<circle cx="300" cy="300" r="300" fill="${brandColors.base}"/>`));
    const { eye, mouth, faces } = bruhGeometry;
    assert.deepEqual(ellipses(svg), [
      { cx: faces.original.leftEye.x, cy: faces.original.leftEye.y, rx: eye.rx, ry: eye.ry, fill: brandColors.eye },
      { cx: faces.original.rightEye.x, cy: faces.original.rightEye.y, rx: eye.rx, ry: eye.ry, fill: brandColors.eye },
      { cx: faces.original.mouth.x, cy: faces.original.mouth.y, rx: mouth.rx, ry: mouth.ry, fill: brandColors.mouth },
    ]);
  });

  test("in the small cut has eyes and mouth twice as tall and the eyes a little wider, so a face shows at 16px", () => {
    assert.deepEqual(CUTS, { large: { eyeRx: 40, mouthRx: 120, ry: 10 }, small: { eyeRx: 44, mouthRx: 120, ry: 20 } });
    const [left, right, mouth] = ellipses(bruhSvg({ cut: "small", variant: "right" }));
    const face = bruhGeometry.faces.right;
    assert.deepEqual([left.cx, left.cy, left.rx, left.ry], [face.leftEye.x, face.leftEye.y, 44, 20]);
    assert.deepEqual([right.rx, right.ry], [44, 20]);
    assert.deepEqual([mouth.cx, mouth.rx, mouth.ry], [face.mouth.x, 120, 20]);
  });

  test("takes other colors, for a palette", () => {
    const svg = bruhSvg({ colors: { base: "#111111", eye: "#222222", mouth: "#333333" } });
    assert.match(svg, /fill="#111111"/);
    assert.deepEqual(ellipses(svg).map((e) => e.fill), ["#222222", "#222222", "#333333"]);
  });

  test("its features are drawn at any centre and size, as Pith's icon draws them", () => {
    // Pith's slice: a face of radius 372 on a 1024 canvas, features 14 units tall. Its script writes these numbers.
    assert.deepEqual(bruhFeatures(512, 512, 372, { ry: 14 }), [
      { cx: 385.52, cy: 416.52, rx: 49.6, ry: 17.36, fill: brandColors.eye },
      { cx: 637.24, cy: 416.52, rx: 49.6, ry: 17.36, fill: brandColors.eye },
      { cx: 520.68, cy: 608.72, rx: 148.8, ry: 17.36, fill: brandColors.mouth },
    ]);
  });
});

describe("the app icon", () => {
  test("is the Bruh on the darkest longan, 62.5% of the side, inside a maskable icon's safe circle", () => {
    const svg = appIconSvg(512);
    assert.match(svg, /viewBox="0 0 512 512"/);
    assert.match(svg, new RegExp(`<rect width="512" height="512" fill="${brandColors.ground}"/>`));
    const [, r] = svg.match(/<circle cx="256" cy="256" r="([\d.]+)"/) ?? [];
    assert.equal(Number(r), 160);
    assert.ok((2 * Number(r)) / 512 <= 0.8);
  });

  test("uses the large cut, since it is drawn at 180px and over", () => {
    const [eye] = ellipses(appIconSvg(512));
    assert.equal(eye.ry, Number(((10 * 160) / 300).toFixed(2)));
  });
});

describe("the manifest", () => {
  test("names the app, its two icons for any use and for a mask, and the darkest longan around them", () => {
    const manifest = JSON.parse(webManifest({ name: "Domains" }));
    assert.equal(manifest.name, "Domains");
    assert.equal(manifest.short_name, "Domains");
    assert.equal(manifest.theme_color, brandColors.ground);
    assert.equal(manifest.background_color, brandColors.ground);
    assert.deepEqual(
      manifest.icons.map((icon: { src: string; sizes: string; purpose: string }) => [icon.src, icon.sizes, icon.purpose]),
      [
        ["/icon-192.png", "192x192", "any"],
        ["/icon-512.png", "512x512", "any"],
        ["/icon-512.png", "512x512", "maskable"],
      ],
    );
  });
});

describe("the ICO", () => {
  test("holds each PNG as it is, after a header and a directory entry", () => {
    const png = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]);
    const ico = icoOf([{ size: 32, data: png }]);
    const view = new DataView(ico.buffer, ico.byteOffset, ico.byteLength);
    assert.deepEqual([view.getUint16(0, true), view.getUint16(2, true), view.getUint16(4, true)], [0, 1, 1]);
    assert.deepEqual([ico[6], ico[7]], [32, 32]);
    assert.equal(view.getUint16(10, true), 1, "one plane");
    assert.equal(view.getUint16(12, true), 32, "32 bits a pixel");
    assert.equal(view.getUint32(14, true), png.length);
    assert.equal(view.getUint32(18, true), 22);
    assert.deepEqual([...ico.slice(22)], [...png]);
  });

  test("writes 256 as 0, as the format asks", () => {
    const ico = icoOf([{ size: 256, data: new Uint8Array(4) }]);
    assert.deepEqual([ico[6], ico[7]], [0, 0]);
  });
});

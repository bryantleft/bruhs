// The PNG reader the browser tests measure captures with.
import assert from "node:assert/strict";
import { test } from "node:test";
import { crc32, deflateSync } from "node:zlib";
import { decode, inkOf, isColored, leanOf } from "./browser/png.mjs";

/** A PNG of 8-bit pixels, each row stored with the filter named, so the reader's undoing of each filter is tested. */
function encode(width, height, channels, pixelAt, filter = 0) {
  const stride = width * channels;
  const raw = Buffer.alloc((stride + 1) * height);
  const plain = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) plain.set(pixelAt(x, y).slice(0, channels), y * stride + x * channels);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = filter;
    for (let i = 0; i < stride; i++) {
      const a = i >= channels ? plain[y * stride + i - channels] : 0;
      const b = y ? plain[(y - 1) * stride + i] : 0;
      const c = y && i >= channels ? plain[(y - 1) * stride + i - channels] : 0;
      const p = a + b - c;
      const [pa, pb, pc] = [Math.abs(p - a), Math.abs(p - b), Math.abs(p - c)];
      const predicted = [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][filter];
      raw[y * (stride + 1) + 1 + i] = (plain[y * stride + i] - predicted) & 255;
    }
  }
  const chunk = (type, body) => {
    const out = Buffer.alloc(12 + body.length);
    out.writeUInt32BE(body.length, 0);
    out.write(type, 4, "latin1");
    body.copy(out, 8);
    out.writeUInt32BE(crc32(out.subarray(4, 8 + body.length)), 8 + body.length);
    return out;
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, channels === 4 ? 6 : 2, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk("IHDR", header), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}

const noise = (x, y) => [(x * 37 + y * 11) & 255, (x * 5 + y * 91) & 255, (x * 13 + y * 7) & 255, 255];

test("reads back every pixel, whichever way a row was stored", () => {
  for (const channels of [3, 4]) {
    for (const filter of [0, 1, 2, 3, 4]) {
      const image = decode(encode(7, 5, channels, noise, filter));
      assert.deepEqual([image.width, image.height, image.channels], [7, 5, channels]);
      for (let y = 0; y < 5; y++) for (let x = 0; x < 7; x++) assert.deepEqual(image.at(x, y), noise(x, y).slice(0, channels), `filter ${filter}, ${channels} channels, at ${x},${y}`);
    }
  }
});

test("refuses what it can't read, and says what that is", () => {
  assert.throws(() => decode(Buffer.from("not a picture")), /not a PNG/);
  const interlaced = encode(2, 2, 3, noise);
  interlaced[28] = 1;
  assert.throws(() => decode(interlaced), /interlace 1/);
});

/** White ink on black: an upright bar, or one that leans right by an angle, 8px wide and 120px tall. */
const bar = (degrees) => (x, y) => {
  const left = 40 + (140 - y) * Math.tan((degrees * Math.PI) / 180);
  return y >= 20 && y < 140 && x >= left && x < left + 8 ? [255, 255, 255, 255] : [0, 0, 0, 255];
};

test("measures the lean of an upright stroke as none, and of a slanted one as its angle", () => {
  assert.ok(Math.abs(leanOf(decode(encode(160, 160, 3, bar(0))))) < 0.5);
  assert.ok(Math.abs(leanOf(decode(encode(160, 160, 3, bar(11)))) - 11) < 0.6);
  assert.ok(Math.abs(leanOf(decode(encode(160, 160, 3, bar(24)))) - 24) < 0.8);
});

test("measures a lean on a light ground as well as a dark one", () => {
  const dark = bar(11);
  const onLight = (x, y) => dark(x, y).map((value, i) => (i < 3 ? 255 - value : value));
  assert.ok(Math.abs(leanOf(decode(encode(160, 160, 3, onLight))) - 11) < 0.6);
});

test("has no lean to report for a picture with no ink", () => {
  assert.throws(() => leanOf(decode(encode(20, 20, 3, () => [0, 0, 0, 255]))), /no ink/);
});

test("counts ink, and tells one hue from several", () => {
  assert.equal(inkOf(decode(encode(160, 160, 3, bar(0)))), 8 * 120);
  assert.equal(isColored(decode(encode(160, 160, 3, bar(0)))), false);
  const star = (x, y) => (y >= 20 && y < 140 && x >= 40 && x < 100 ? [250, 200, 40, 255] : [0, 0, 0, 255]);
  assert.equal(isColored(decode(encode(160, 160, 3, star))), true);
});

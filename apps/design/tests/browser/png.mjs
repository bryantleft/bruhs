/**
 * Reads a capture and measures what is in it, for tests of what only pixels show: whether a letter leans, whether a
 * character is drawn in color. It reads 8-bit RGB and RGBA pictures that are not interlaced, which is what Chrome's
 * captures are, with nothing but Node.
 */
import { inflateSync } from "node:zlib";

/**
 * @typedef {{ width: number, height: number, channels: number, data: Buffer, at(x: number, y: number): number[] }} Picture
 */

/**
 * The pixels of a PNG.
 * @param {Buffer} png
 * @returns {Picture}
 */
export function decode(png) {
  if (png.length < 8 || png.readUInt32BE(0) !== 0x89504e47) throw new Error("This is not a PNG.");
  let width = 0;
  let height = 0;
  let channels = 0;
  const parts = [];
  for (let at = 8; at < png.length; ) {
    const length = png.readUInt32BE(at);
    const type = png.toString("latin1", at + 4, at + 8);
    const body = png.subarray(at + 8, at + 8 + length);
    if (type === "IHDR") {
      width = body.readUInt32BE(0);
      height = body.readUInt32BE(4);
      const [depth, color, , , interlace] = body.subarray(8);
      if (depth !== 8 || (color !== 2 && color !== 6) || interlace !== 0) throw new Error(`This reader can't read a PNG with depth ${depth}, color type ${color}, interlace ${interlace}.`);
      channels = color === 6 ? 4 : 3;
    } else if (type === "IDAT") parts.push(body);
    at += 12 + length;
  }
  const raw = inflateSync(Buffer.concat(parts));
  const stride = width * channels;
  const data = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    const out = data.subarray(y * stride, (y + 1) * stride);
    const up = y ? data.subarray((y - 1) * stride, y * stride) : undefined;
    for (let i = 0; i < stride; i++) {
      const a = i >= channels ? out[i - channels] : 0;
      const b = up ? up[i] : 0;
      const c = up && i >= channels ? up[i - channels] : 0;
      let predicted = 0;
      if (filter === 1) predicted = a;
      else if (filter === 2) predicted = b;
      else if (filter === 3) predicted = (a + b) >> 1;
      else if (filter === 4) {
        const p = a + b - c;
        const [pa, pb, pc] = [Math.abs(p - a), Math.abs(p - b), Math.abs(p - c)];
        predicted = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      } else if (filter !== 0) throw new Error(`This reader doesn't know PNG filter ${filter}.`);
      out[i] = (line[i] + predicted) & 255;
    }
  }
  return { width, height, channels, data, at: (x, y) => [...data.subarray(y * stride + x * channels, y * stride + x * channels + channels)] };
}

/** Whether a pixel is ink: far enough from the picture's ground, which is the color of its top left corner. */
function inkTest(picture) {
  const ground = picture.at(0, 0);
  return (x, y) => {
    const at = (y * picture.width + x) * picture.channels;
    return Math.abs(picture.data[at] - ground[0]) + Math.abs(picture.data[at + 1] - ground[1]) + Math.abs(picture.data[at + 2] - ground[2]) > 150;
  };
}

/**
 * How many pixels of a picture are ink.
 * @param {Picture} picture
 */
export function inkOf(picture) {
  const ink = inkTest(picture);
  let count = 0;
  for (let y = 0; y < picture.height; y++) for (let x = 0; x < picture.width; x++) if (ink(x, y)) count += 1;
  return count;
}

/**
 * The lean of the first upright stroke in a picture, in degrees: none for upright, positive when its top is to the
 * right of its foot. It follows the stroke's left edge between a quarter and three quarters of the ink's height.
 * @param {Picture} picture
 */
export function leanOf(picture) {
  const ink = inkTest(picture);
  const leftEdge = (y) => {
    for (let x = 0; x < picture.width; x++) if (ink(x, y)) return x;
    return -1;
  };
  let top = -1;
  let bottom = -1;
  for (let y = 0; y < picture.height; y++) {
    if (leftEdge(y) < 0) continue;
    if (top < 0) top = y;
    bottom = y;
  }
  if (top < 0) throw new Error("The picture has no ink to measure.");
  const height = bottom - top;
  // A line through the edge at every row between the two, by least squares, so one ragged row doesn't decide it.
  const rows = [];
  for (let y = top + Math.round(height * 0.25); y <= top + Math.round(height * 0.75); y++) {
    const x = leftEdge(y);
    if (x >= 0) rows.push([y, x]);
  }
  const meanY = rows.reduce((sum, [y]) => sum + y, 0) / rows.length;
  const meanX = rows.reduce((sum, [, x]) => sum + x, 0) / rows.length;
  const slope = rows.reduce((sum, [y, x]) => sum + (y - meanY) * (x - meanX), 0) / rows.reduce((sum, [y]) => sum + (y - meanY) ** 2, 0);
  // The edge moves left as y grows when the stroke leans right.
  return (Math.atan(-slope) * 180) / Math.PI;
}

/**
 * Whether a picture's ink holds color: more than a sixth of it far from grey. An emoji does. Text in one ink doesn't.
 * @param {Picture} picture
 */
export function isColored(picture) {
  const ink = inkTest(picture);
  let inked = 0;
  let colored = 0;
  for (let y = 0; y < picture.height; y++) {
    for (let x = 0; x < picture.width; x++) {
      if (!ink(x, y)) continue;
      inked += 1;
      const [r, g, b] = picture.at(x, y);
      if (Math.max(r, g, b) - Math.min(r, g, b) > 40) colored += 1;
    }
  }
  return inked > 0 && colored / inked > 1 / 6;
}

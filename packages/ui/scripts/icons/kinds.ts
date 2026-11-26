/**
 * Bruhs' own drawings of the kinds of file, and of the places files live. The disk map tells kinds apart by eight of
 * these at 14px, so each keeps an outline of its own: brackets, a framed peak, two heavy bands, two stems, a page, a
 * lidded box, digits and a ringed mark.
 */
import type { Draw } from "./pen.ts";
import { before, chevron } from "./shapes.ts";

export const KINDS: Record<string, Draw> = {
  archive: (p) => {
    const { c, w, size } = p;
    // A lid, a box under it, and the slot a label slides into.
    const lid = c(2.5);
    // The lid's hollow is one clear row at 16. Above that it is a row and a half, since the lid starts on a whole pixel.
    const under = lid + 2 * w + p.pick(1, 1.5, 1.5);
    p.frame(c(1.5), lid, size - c(1.5), under, 1.5);
    p.frame(c(2.5), under - w, size - c(2.5), size - c(1.5), [0, 0, 2, 2]);
    p.rect(c(6), under + 2, size - c(6), under + 2 + w);
  },

  binary: (p) => {
    const { c, w, size } = p;
    // Two rows of digits: 0 1 over 1 0. A nought is a rounded box, and a one an upright with a flag.
    const top = c(1.5);
    const tall = c(5.5);
    const wide = c(4.5);
    const edge = c(2.5);
    const low = size - top - tall;
    p.frame(edge, top, edge + wide, top + tall, 2);
    p.rect(size - c(4) - w, top, size - c(4), top + tall);
    p.rect(size - c(4) - 2 * w, top, size - c(4) - w, top + w);
    p.rect(c(4), low, c(4) + w, low + tall);
    p.rect(c(4) - w, low, c(4), low + w);
    p.frame(size - edge - wide, low, size - edge, low + tall, 2);
  },

  code: (p) => {
    const { c, u, size } = p;
    const m = size / 2;
    const reach = c(3);
    // Two brackets and the slash between them, its ends cut level.
    chevron(p, [c(2.5), m], reach, "left");
    chevron(p, [size - c(2.5), m], reach, "right");
    p.stroke([[m - u(1.25), size - c(3)], [m + u(1.25), c(3)]], { a: "h", b: "h" });
  },

  "film-strip": (p) => {
    const { c, w, size } = p;
    const m = size / 2;
    const [x1, y1, x2, y2] = [c(1.5), c(3), size - c(1.5), size - c(3)];
    const band = c(3);
    // A strip of film: two heavy bands, the frame between them open, and three sprocket holes in each band.
    p.rbox(x1, y1, x2, y2, 2);
    p.rbox(x1 + w, y1 + band, x2 - w, y2 - band, 0, true);
    const hole = c(1);
    for (const top of [y1 + 1, y2 - band + 1]) {
      for (const middle of [m - c(4), m, m + c(4)]) p.rbox(middle - hole, top, middle + hole, top + band - 2, 0, true);
    }
  },

  image: (p) => {
    const { c, w, size } = p;
    const [x1, y1, x2, y2] = [c(1.5), c(2.5), size - c(1.5), size - c(2.5)];
    // A framed picture: a peak rising out of its foot, and a sun.
    p.frame(x1, y1, x2, y2, 2);
    const peak: [number, number] = [c(6.5), c(8)];
    const drop = y2 - peak[1] + 1;
    p.stroke([[peak[0] - drop, peak[1] + drop], peak, [peak[0] + drop, peak[1] + drop]], { clip: { minX: x1 + w, maxX: x2 - w, maxY: y2 - w } });
    p.circle(size - c(5.5), c(6.5), p.pick(1, 1.25, 1.5));
  },

  "music-notes": (p) => {
    const { c, w, u, size } = p;
    // Two notes on one beam: a level beam, two stems, and a solid head at the foot of each.
    const [left, right] = [c(5.5), size - c(2.5)];
    const top = c(2);
    const radius = u(2.25);
    const foot = size - c(1.5) - radius;
    p.rect(left, top, right, top + w);
    for (const stem of [left + w, right]) {
      p.rect(stem - w, top, stem, foot);
      p.circle(stem - radius, foot, radius);
    }
  },

  question: (p) => {
    const { c, o, w, axis, size } = p;
    // A ring, and in it a hook, a short stem and a dot.
    p.ring(axis, size / 2, c(6.5));
    const cy = c(6);
    // A radius a quarter off the grid, so the stem that hangs from the hook starts on it.
    const radius = o(1.75);
    p.arc(axis, cy, radius, 180, 450);
    const dot = c(10.5);
    // The stem ends on a whole pixel, so a clear row parts it from the dot.
    p.rect(axis - w / 2, cy + radius - w / 2, axis + w / 2, before(dot));
    p.rect(axis - w / 2, dot, axis + w / 2, dot + w);
  },

  "hard-drive": (p) => {
    const { c, size } = p;
    // A drive lying flat, with its one light.
    p.frame(c(1.5), c(4.5), size - c(1.5), size - c(4.5), 2);
    p.circle(size - c(4.5), size / 2, p.pick(1, 1.25, 1.5));
  },

  hash: (p) => {
    const { c, l, size } = p;
    // Two uprights and two levels. They cross, since crossing is what the sign is.
    const [near, far] = [c(2.5), size - c(2.5)];
    p.vline(l(5), near, far);
    p.vline(size - l(5), near, far);
    p.hline(near, far, l(5));
    p.hline(near, far, size - l(5));
  },
};

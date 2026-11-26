/** Bruhs' own drawings of what a control does: go up a level, filter, list, play, type. */
import type { Draw } from "./pen.ts";
import { chevron } from "./shapes.ts";

export const CONTROLS: Record<string, Draw> = {
  "arrow-elbow-left-up": (p) => {
    const { c, l, r, o } = p;
    // Along the foot from the right, a turn at the left, and up to a head.
    const x = l(4.5);
    const foot = r(13);
    const reach = o(3.25);
    const tip = c(6) - reach;
    p.stroke([[c(13.5), foot], [x, foot], [x, tip]]);
    chevron(p, [x, tip], reach, "up");
  },

  "funnel-simple": (p) => {
    const { c, w, size } = p;
    // Three levels, each shorter than the one above.
    const top = c(4);
    const step = w + c(2);
    [c(1.5), c(4), c(6.5)].forEach((edge, row) => p.rect(edge, top + row * step, size - edge, top + row * step + w));
  },

  list: (p) => {
    const { c, w, size } = p;
    const top = c(3.5);
    const step = c(4);
    for (let row = 0; row < 3; row++) p.rect(c(2.5), top + row * step, size - c(2.5), top + row * step + w);
  },

  "dots-three": (p) => {
    const { size } = p;
    // Three dots. A dot an odd number of pixels across sits on a pixel's middle, and an even one on a line.
    const radius = p.pick(1.5, 2, 2.5);
    const middle = size / 2 + p.pick(0.5, 0, 0.5);
    const step = p.pick(5, 6, 7);
    for (const column of [-1, 0, 1]) p.circle(middle + column * step, middle, radius);
  },

  keyboard: (p) => {
    const { c, w, size } = p;
    const m = size / 2;
    const top = c(3);
    // A board, a row of three keys, and the long key under them. The rows are a stroke and a half apart, so a whole
    // row of pixels is empty between them on a standard screen.
    p.frame(c(1.5), top, size - c(1.5), size - top, 2);
    // The two rows sit in the middle of the board, whatever its height.
    const row = Math.round((size / 2 - (2 * w + 1.5) / 2) * 2) / 2;
    for (const [from, to] of [[m - c(4), m - c(2)], [m - c(1), m + c(1)], [m + c(2), m + c(4)]]) p.rect(from, row, to, row + w);
    p.rect(m - c(3), row + w + 1.5, m + c(3), row + w + 1.5 + w);
  },

  "text-aa": (p) => {
    const { c, o, w, u, size } = p;
    // A capital and a small letter on one line.
    const line = size - c(3);
    const apex: [number, number] = [c(5.25), c(3.25)];
    const spread = u(3.5);
    p.stroke([[apex[0] - spread, line], apex, [apex[0] + spread, line]], { a: "h", b: "h", clip: { minY: c(3) } });
    const bar = c(9.5);
    // The bar ends on the middle of each leg, where the leg's own ink hides its ends.
    const lean = (spread * (bar + w / 2 - apex[1])) / (line - apex[1]);
    p.rect(apex[0] - lean, bar, apex[0] + lean, bar + w);
    // The small one: a bowl, and a stem down its right side.
    const stem = size - c(1.5);
    const radius = o(2.25);
    p.ring(stem - radius, line - radius, radius);
    p.rect(stem - w, line - 2 * radius, stem, line);
  },

  play: (p) => {
    const { c, l, size } = p;
    const m = size / 2;
    const x = l(3.5);
    const [top, foot] = [c(2.5), size - c(2.5)];
    // A triangle pointing right, its corners cut where they would run past the picture's bounds.
    p.stroke([[x, m], [x, top + 0.2], [size - c(2.75), m], [x, foot - 0.2], [x, m]], { clip: { minY: c(1.5), maxY: size - c(1.5), maxX: size - c(1.5) } });
  },

  pause: (p) => {
    const { c, size } = p;
    // Two bars. Each starts on a half pixel and is a whole number of pixels wide, so what is hollow in it is whole
    // pixels, which a standard screen can show.
    const [top, foot] = [c(2.5), size - c(2.5)];
    const edge = Math.floor(c(2.5)) + 0.5;
    const wide = p.pick(4, 5, 6);
    p.frame(edge, top, edge + wide, foot, 1.5);
    p.frame(size - edge - wide, top, size - edge, foot, 1.5);
  },

  "clock-counter-clockwise": (p) => {
    const { c, l, r, axis } = p;
    // A corner at the top left, where the hand of an arrow would be, and the face running on round from it.
    const [x, y] = [l(2), r(7.5)];
    p.stroke([[x, c(3)], [x, y], [c(6.5), y]]);
    const radius = Math.hypot(axis - x, axis - y);
    const from = (Math.atan2(y - axis, x - axis) * 180) / Math.PI + 360;
    p.arc(axis, axis, radius, 250, from + 360);
    // The hands: up, and to the right.
    p.stroke([[axis, c(5)], [axis, axis], [c(11.5), axis]]);
  },

  pulse: (p) => {
    const { c, axis, size } = p;
    // A level line that jumps up, drops below, and settles. Its two peaks are cut flat.
    p.stroke([[c(1.5), axis], [c(4.25), axis], [c(6.25), c(3)], [c(9.75), size - c(3)], [c(11.75), axis], [size - c(1.5), axis]], { clip: { minY: c(1.5), maxY: size - c(1.5) } });
  },

  leaf: (p) => {
    const { c, size } = p;
    // A leaf pointing up and to the right: two round corners and two sharp ones, and the rib that runs on as its stalk.
    const [x1, y1, x2, y2] = [c(3.5), c(2), size - c(2), size - c(3.5)];
    const round = (x2 - x1) * 0.62;
    p.frame(x1, y1, x2, y2, [round, 0, round, 0]);
    p.stroke([[c(2), size - c(2)], [c(9.5), size - c(9.5)]], { a: "corner", b: "corner" });
  },

  key: (p) => {
    const { c, w, size } = p;
    // A round bow at the top right, a shank down to the left, and two wards on it.
    const bow: [number, number] = [size - c(5.5), c(5.5)];
    const radius = c(4);
    p.ring(bow[0], bow[1], radius);
    const from = (radius - w / 2) * Math.SQRT1_2;
    const end = c(2.5);
    p.stroke([[bow[0] - from, bow[1] + from], [end, bow[0] + bow[1] - end]], { b: "corner" });
    for (const along of [c(2), c(4.5)]) {
      const [x, y] = [end + along, bow[0] + bow[1] - end - along];
      p.stroke([[x, y], [x + c(2), y + c(2)]], { b: "corner" });
    }
  },
};

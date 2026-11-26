/** Bruhs' own drawings of a state: a notice, a warning, a lock left open, an appearance. */
import type { Draw } from "./pen.ts";
import { mark, shackle, sign } from "./shapes.ts";

export const STATES: Record<string, Draw> = {
  info: (p) => {
    sign(p);
    // The dot ends on a whole pixel, so the gap under it is one clear row.
    mark(p, p.pick(4.5, 5.5, 7.5), p.c(4), true);
  },

  "warning-circle": (p) => {
    sign(p);
    // The stem starts and ends on whole pixels: every row of it is fully inked, and the row under it is clear.
    mark(p, p.pick(5, 6, 8), p.c(4));
  },

  "shield-warning": (p) => {
    const { c, l, axis, size } = p;
    // A shield: a level top, two sides, and a point at the foot on 45 degrees.
    const top = l(1.5);
    const half = axis - l(2.5);
    const turn = c(8);
    p.stroke([[axis, top], [axis - half, top], [axis - half, turn], [axis, turn + half], [axis + half, turn], [axis + half, top], [axis, top]], { clip: { maxY: size - c(1.5) } });
    // The mark sits high, where the shield is wide: its dot stays well clear of the sides as they close to the point.
    mark(p, c(4), p.pick(3, 5, 7));
  },

  "lock-open": (p) => {
    const { c, o, w, axis } = p;
    const [x1, y1, x2, y2] = [axis - o(5.75), c(6.5), axis + o(5.75), c(14.5)];
    p.frame(x1, y1, x2, y2, 2);
    shackle(p, y1, true);
    const hole = c(10);
    p.rect(axis - w / 2, hole, axis + w / 2, hole + w);
  },

  "circle-half": (p) => {
    const { c, size } = p;
    const m = size / 2;
    const radius = c(6.5);
    // A ring, its right half solid.
    p.ring(m, m, radius);
    p.raw(`M${m} ${m - radius}A${radius} ${radius} 0 0 1 ${m} ${m + radius}Z`);
  },

  monitor: (p) => {
    const { c, w, size } = p;
    // A screen, and its foot 1px below. The foot's top is on a whole pixel, so the row between the two is clear.
    const foot = size - p.pick(1.5, 2.5, 2.5);
    p.frame(c(1.5), c(2), size - c(1.5), foot - w - 1, 2);
    p.rect(c(5), foot - w, size - c(5), foot);
  },

  moon: (p) => {
    const { c, w, u, size } = p;
    // A crescent: a disc with a second disc taken out of its top right, drawn as an outline.
    const m = size / 2;
    const [big, bite] = [c(6.25), u(5.25)];
    const from: [number, number] = [m - u(0.25), m + u(0.25)];
    const cut: [number, number] = [from[0] + u(3.5), from[1] - u(3.5)];
    const crescent = (r1: number, r2: number, hole: boolean): void => {
      // Where the two circles meet.
      const d = Math.hypot(cut[0] - from[0], cut[1] - from[1]);
      const along = (r1 * r1 - r2 * r2 + d * d) / (2 * d);
      const up = Math.sqrt(Math.max(0, r1 * r1 - along * along));
      const [ux, uy] = [(cut[0] - from[0]) / d, (cut[1] - from[1]) / d];
      const a = [from[0] + ux * along - uy * up, from[1] + uy * along + ux * up];
      const b = [from[0] + ux * along + uy * up, from[1] + uy * along - ux * up];
      // Round the long way on the disc, and back along the bite.
      if (!hole) p.raw(`M${a[0]} ${a[1]}A${r1} ${r1} 0 1 1 ${b[0]} ${b[1]}A${r2} ${r2} 0 0 0 ${a[0]} ${a[1]}Z`);
      else p.raw(`M${a[0]} ${a[1]}A${r2} ${r2} 0 0 1 ${b[0]} ${b[1]}A${r1} ${r1} 0 1 0 ${a[0]} ${a[1]}Z`);
    };
    crescent(big, bite, false);
    crescent(big - w, bite + w, true);
  },

  sun: (p) => {
    const { o, w, axis } = p;
    // A ring and eight rays, the four on the square cut flat and the four between them cut square to their slant.
    p.ring(axis, axis, o(3.25));
    const [near, far] = [o(4.75), o(6.75)];
    for (const sign of [-1, 1]) {
      p.rect(axis - w / 2, axis + sign * near, axis + w / 2, axis + sign * far);
      p.rect(axis + sign * near, axis - w / 2, axis + sign * far, axis + w / 2);
      for (const other of [-1, 1]) p.stroke([[axis + sign * near * Math.SQRT1_2, axis + other * near * Math.SQRT1_2], [axis + sign * far * Math.SQRT1_2, axis + other * far * Math.SQRT1_2]]);
    }
  },
};

/**
 * The nine fruits the palette is named for, in the set's outline. On the site each sits beside its color, in that
 * color. A fruit is drawn round its own middle, so its curves are left as they scale and only its stalk, its frame and
 * its bounds are put on the grid.
 */
import type { Draw, Pen } from "./pen.ts";

type Point = readonly [number, number];
const TURN = Math.PI * 2;
const polar = (cx: number, cy: number, radius: number, turn: number): Point => [cx + radius * Math.cos(turn * TURN), cy + radius * Math.sin(turn * TURN)];

/** A stalk: a short upright stroke on the axis, and a leaf going up to its right when asked for. */
function stalk(p: Pen, top: number, foot: number, leaf = false): void {
  const { c, o, axis } = p;
  p.vline(axis, c(top), c(foot));
  if (!leaf) return;
  const reach = o(3.25);
  p.stroke([[axis, c(top) + reach], [axis + reach, c(top)]], { b: "corner" });
}

/** A stub: a stalk a pixel thicker than a stroke, for a fruit that hangs heavy. Both its edges sit on the grid. */
function stub(p: Pen, top: number, foot: number): void {
  const { w, axis } = p;
  p.rect(axis - w / 2 - 0.5, top, axis + w / 2 + 0.5, foot);
}

export const FRUITS: Record<string, Draw> = {
  lychee: (p) => {
    const { c, w, u, axis } = p;
    const cy = c(9);
    // A rough skin: a round body with a ring of bumps on its edge.
    p.circle(axis, cy, u(4.6));
    for (let i = 0; i < 11; i++) p.circle(...polar(axis, cy, u(4.4), i / 11 + 0.02), u(1.15));
    p.circle(axis, cy, u(5.25) - w, true);
    stalk(p, 1, 4, true);
  },

  persimmon: (p) => {
    const { c, u, axis, size } = p;
    // Squat, with a four-pointed calyx sitting on top.
    p.frame(c(1.5), c(5), size - c(1.5), size - c(1.5), u(4.5));
    const y = c(5.5);
    p.poly([[axis - u(4), y], [axis - u(1), y - u(1)], [axis, y - u(3.5)], [axis + u(1), y - u(1)], [axis + u(4), y], [axis + u(1), y + u(1)], [axis, y + u(2.5)], [axis - u(1), y + u(1)]]);
  },

  durian: (p) => {
    const { c, w, u, axis } = p;
    const cy = c(9);
    // Taller than wide, with a saw edge of thorns all round it, and a thick stalk.
    const thorns = 11;
    const [rx, ry, valley] = [u(5.25), u(6), 0.76];
    const outside: Point[] = [];
    for (let i = 0; i < thorns * 2; i++) {
      const out = i % 2 === 0 ? 1 : valley;
      const turn = i / (thorns * 2) - 0.25;
      outside.push([axis + rx * out * Math.cos(turn * TURN), cy + ry * out * Math.sin(turn * TURN)]);
    }
    p.poly(outside);
    // The wall is a stroke thick where it is thinnest, between two thorns.
    const inside: Point[] = [];
    for (let i = 0; i < 32; i++) inside.push([axis + (rx * valley - w) * Math.cos((i / 32) * TURN), cy + (ry * valley - w) * Math.sin((i / 32) * TURN)]);
    p.poly(inside, true);
    stub(p, c(1), c(3.5));
  },

  pandan: (p) => {
    const { c, u, axis, size } = p;
    const foot: Point = [axis, size - c(1)];
    // Three blades from one foot, each a long pointed leaf.
    const blade = (tip: Point, belly: number): void => {
      const [dx, dy] = [tip[0] - foot[0], tip[1] - foot[1]];
      const length = Math.hypot(dx, dy);
      const [nx, ny] = [-dy / length, dx / length];
      const middle: Point = [foot[0] + dx * 0.45, foot[1] + dy * 0.45];
      const [a, b]: [Point, Point] = [[middle[0] - nx * belly, middle[1] - ny * belly], [middle[0] + nx * belly, middle[1] + ny * belly]];
      // The foot is cut level, and is the same for all three: none of them reaches below it.
      p.poly([[foot[0] - u(0.75), foot[1]], a[0] < b[0] ? a : b, tip, a[0] < b[0] ? b : a, [foot[0] + u(0.75), foot[1]]]);
    };
    blade([axis, c(1)], u(1.5));
    blade([c(2), c(4.5)], u(1.4));
    blade([size - c(1.5), c(4.5)], u(1.4));
  },

  blueberry: (p) => {
    const { c, u, size } = p;
    const m = size / 2;
    const cy = c(8.5);
    p.ring(m, cy, c(6));
    // The crown: a small five-pointed star near the top.
    const star: Point[] = [];
    for (let i = 0; i < 10; i++) star.push(polar(m, cy - u(1.75), i % 2 === 0 ? u(2.5) : u(1.05), i / 10 - 0.25));
    p.poly(star);
  },

  mangosteen: (p) => {
    const { c, w, u, axis } = p;
    const cy = c(9.5);
    const top = cy - u(5.25);
    p.ring(axis, cy, u(5.25));
    // A thick stalk, and a thick round sepal lifting off the fruit either side of it.
    for (const side of [-1, 1]) {
      const tip: Point = [axis + side * u(2.9), top - u(1.4)];
      p.stroke([[axis + side * u(0.25), top + u(1.25)], tip], { width: u(2) });
      p.circle(tip[0], tip[1], u(1));
    }
    stub(p, c(1), top + w / 2);
  },

  dragonfruit: (p) => {
    const { c, w, u, axis } = p;
    const cy = c(10);
    // An oval with a crown of three flames, and a scale lifting off each side.
    const oval = (rx: number, ry: number, hole: boolean): void => {
      const points: Point[] = [];
      for (let i = 0; i < 40; i++) points.push([axis + rx * Math.cos((i / 40) * TURN), cy + ry * Math.sin((i / 40) * TURN)]);
      p.poly(points, hole);
    };
    oval(u(4.5), u(4.9), false);
    oval(u(4.5) - w, u(4.9) - w, true);
    const flame = (points: readonly Point[]): void => p.poly(points.map(([x, y]): Point => [axis + u(x), cy + u(y)]));
    flame([[-1.1, -4.3], [0, -8.5], [1.1, -4.3]]);
    flame([[-3.3, -3.1], [-4.75, -7], [-1.2, -4.6]]);
    flame([[3.3, -3.1], [4.75, -7], [1.2, -4.6]]);
    flame([[-4.2, 1.6], [-6.75, -1.75], [-4.4, -1]]);
    flame([[4.2, 1.6], [6.5, -1.75], [4.4, -1]]);
  },

  rambutan: (p) => {
    const { u, size } = p;
    const m = size / 2;
    p.ring(m, m, u(4));
    // Soft spines: twelve bent hairs that all sweep the same way, finer than a stroke. Twelve divides by four, so
    // the picture is the same on each of its four sides, and a standard screen draws it as an even fuzz.
    const hairs = 12;
    for (let i = 0; i < hairs; i++) {
      const turn = i / hairs;
      p.stroke([polar(m, m, u(3.6), turn), polar(m, m, u(5.25), turn + 0.02), polar(m, m, u(6.6), turn + 0.075)], { width: p.pick(1, 1.25, 1.25) });
    }
  },

  longan: (p) => {
    const { c, u, axis } = p;
    const cy = c(9);
    // The dragon's eye: a thin skin, and the dark seed showing through.
    p.ring(axis, cy, u(5.25));
    p.circle(axis, cy, u(2));
    stalk(p, 1, 4.25, true);
  },
};

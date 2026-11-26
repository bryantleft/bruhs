/** Shapes more than one of Bruhs' own drawings is made of. */
import type { Pen } from "./pen.ts";

export type Point = readonly [number, number];

/** A chevron: two 45-degree strokes from a corner, its ends cut to corners on the grid. `tip` is the corner, on the stroke's middle. */
export function chevron(p: Pen, tip: Point, reach: number, toward: "left" | "right" | "up" | "down"): void {
  const [x, y] = tip;
  const ends: Record<typeof toward, [Point, Point]> = {
    right: [[x - reach, y - reach], [x - reach, y + reach]],
    left: [[x + reach, y - reach], [x + reach, y + reach]],
    down: [[x - reach, y - reach], [x + reach, y - reach]],
    up: [[x - reach, y + reach], [x + reach, y + reach]],
  };
  const [a, b] = ends[toward];
  p.stroke([a, tip, b], { a: "corner", b: "corner" });
}

/** An arrow: a shaft on the axis and a 45-degree head whose ends are corners on the grid. */
export function arrow(p: Pen, toward: "left" | "right" | "up" | "down"): void {
  const { c, o, axis } = p;
  const reach = o(4.25);
  const forward = toward === "right" || toward === "down";
  // The tail, and where the head's two ends sit, along the way the arrow points.
  const [tail, ends] = forward ? [c(2), c(9)] : [p.size - c(2), p.size - c(9)];
  const tip = forward ? ends + reach : ends - reach;
  if (toward === "left" || toward === "right") {
    p.hline(tail, tip, axis);
    chevron(p, [tip, axis], reach, toward);
  } else {
    p.vline(axis, tail, tip);
    chevron(p, [axis, tip], reach, toward);
  }
}

/**
 * A padlock's shackle: an arch on the axis, its two legs down to the body's top. Open, its right leg stops short of
 * the body, as a shackle lifted out of it does.
 */
export function shackle(p: Pen, bodyTop: number, open = false): void {
  const { c, o, w, axis } = p;
  const R = o(3.25);
  const r = R - w;
  const top = c(1) + R;
  const right = open ? c(5) : bodyTop;
  p.raw(`M${axis - R} ${bodyTop}L${axis - R} ${top}A${R} ${R} 0 0 1 ${axis + R} ${top}L${axis + R} ${right}L${axis + r} ${right}L${axis + r} ${top}A${r} ${r} 0 0 0 ${axis - r} ${top}L${axis - r} ${bodyTop}Z`);
}

/** A ring on the axis, as wide as the picture allows: the outline of a sign that holds a mark. */
export function sign(p: Pen): void {
  p.ring(p.axis, p.size / 2, p.c(6.5));
}

/**
 * Where a part may start below an edge, or to the right of one, so that a whole pixel is clear between the two: 1px on
 * when the edge is on a whole pixel, and 1.5px on when it is on a half. A 1px gap between two half pixels is two grey
 * rows on a standard screen, and the parts read as one.
 */
export const after = (edge: number): number => Math.ceil(edge + 1);
/** The same, for a part that ends above an edge or to the left of one. */
export const before = (edge: number): number => Math.floor(edge - 1);

/**
 * An exclamation mark or an i on the axis: a stem and a dot, with a whole clear pixel between them. `dotFirst` puts
 * the dot on top, as an i has it.
 */
export function mark(p: Pen, top: number, stem: number, dotFirst = false): void {
  const { w, axis } = p;
  const [first, second] = dotFirst ? [w, stem] : [stem, w];
  const next = after(top + first);
  p.rect(axis - w / 2, top, axis + w / 2, top + first);
  p.rect(axis - w / 2, next, axis + w / 2, next + second);
}

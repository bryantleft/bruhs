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

/** An exclamation mark or an i on the axis: a stem and a dot, 1px apart. `dotFirst` puts the dot on top, as an i has it. */
export function mark(p: Pen, top: number, stem: number, dotFirst = false): void {
  const { w, axis } = p;
  const [dotTop, stemTop] = dotFirst ? [top, top + w + 1] : [top + stem + 1, top];
  p.rect(axis - w / 2, dotTop, axis + w / 2, dotTop + w);
  p.vline(axis, stemTop, stemTop + stem);
}

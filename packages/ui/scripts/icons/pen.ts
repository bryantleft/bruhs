/**
 * A pen for Bruhs' own icons. A drawing is a function of a pen: lines, boxes, rings and arcs given on a 16px grid.
 * Every shape is a filled outline, so an icon is path data that fills by the nonzero rule: a mask, a canvas path or an
 * inline SVG take it as it is, with no stroke to expand.
 *
 * The stroke is 1.5px at every size. The picture grows and the stroke does not. A coordinate given on the 16 grid is
 * moved to the nearest half pixel at the size being drawn, since scaling by 1.25 or 1.5 would leave most edges
 * between pixels, where a standard screen draws them grey. Where that bends a picture, the drawing reads `size` and
 * sets that size by hand.
 */

export type Size = 16 | 20 | 24;
type Point = readonly [number, number];
type Radius = number | readonly [number, number, number, number];
type End = "butt" | "h" | "v" | "corner";
interface Clip {
  minX?: number;
  maxX?: number;
  minY?: number;
  maxY?: number;
}

export interface Pen {
  readonly size: Size;
  /** The stroke's width in pixels. */
  readonly w: number;
  /** How much larger than 16 this size is. */
  readonly k: number;
  /** The middle of a stroke down the middle of the picture. It sits a quarter pixel off a grid line, so the stroke's two edges land on the grid. */
  readonly axis: number;
  /** A place on the 16 grid, at this size, on the nearest half pixel. */
  c(n: number): number;
  /** The middle of a stroke whose left or top edge sits on line n. */
  l(n: number): number;
  /** The middle of a stroke whose right or bottom edge sits on line n. */
  r(n: number): number;
  /** A distance from the axis that puts an edge on the grid: the nearest quarter-off value. */
  o(n: number): number;
  /** A length on the 16 grid at this size, not moved to the grid: a radius, or a place on a slant. */
  u(n: number): number;
  /** Picks a value for this size. */
  pick<T>(at16: T, at20: T, at24: T): T;
  poly(points: readonly Point[], hole?: boolean): void;
  circle(cx: number, cy: number, radius: number, hole?: boolean): void;
  /** A rounded rectangle. `radius` is one number or [top left, top right, bottom right, bottom left]. */
  rbox(x1: number, y1: number, x2: number, y2: number, radius?: Radius, hole?: boolean): void;
  /**
   * A stroked run of straight lines with sharp joins. Ends: "butt" (square to the line), "h" or "v" (cut level or
   * upright through the end point), "corner" (cut both ways, so the end is a corner on the grid). `clip` trims the
   * whole run, in real coordinates.
   */
  stroke(points: readonly Point[], options?: { a?: End; b?: End; clip?: Clip; width?: number }): void;
  /** A level line between two x, centred on y, with flat ends. */
  hline(x1: number, x2: number, y: number, width?: number): void;
  /** An upright line between two y, centred on x, with flat ends. */
  vline(x: number, y1: number, y2: number, width?: number): void;
  rect(x1: number, y1: number, x2: number, y2: number): void;
  /** A ring whose outer edge has the radius given. */
  ring(cx: number, cy: number, outer: number, width?: number): void;
  /** The outline of a rounded box whose outer edges are the bounds given. */
  frame(x1: number, y1: number, x2: number, y2: number, radius?: Radius, width?: number): void;
  /**
   * A curved stroke: part of a ring, from one angle to another in degrees, measured clockwise from three o'clock.
   * Its ends are cut square to the curve. `radius` is the middle of the stroke.
   */
  arc(cx: number, cy: number, radius: number, from: number, to: number, options?: { hole?: boolean; width?: number }): void;
  /** Raw path data, for a shape none of the above makes: M, L, A and Z only. It runs clockwise to fill and the other way to cut. */
  raw(d: string): void;
  /** The drawing so far, as path data. */
  d(): string;
}

/** A drawing: what a pen is told to do. */
export type Draw = (pen: Pen) => void;

const num = (n: number): string => String(Math.round(n * 1000) / 1000);
const half = (n: number): number => Math.round(n * 2) / 2;

/** Signed area in screen coordinates: positive when the points run clockwise as seen. */
function area(points: readonly Point[]): number {
  let total = 0;
  for (let i = 0; i < points.length; i++) {
    const [x1, y1] = points[i];
    const [x2, y2] = points[(i + 1) % points.length];
    total += x1 * y2 - x2 * y1;
  }
  return total / 2;
}

/** Keeps the part of a polygon where `keep(point) >= 0`, a signed distance to a line. */
function clipBy(points: readonly Point[], keep: (point: Point) => number): Point[] {
  const out: Point[] = [];
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    const da = keep(a);
    const db = keep(b);
    if (da >= 0) out.push(a);
    if (da >= 0 !== db >= 0) {
      const t = da / (da - db);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  }
  return out;
}

const four = (radius: Radius): [number, number, number, number] => (typeof radius === "number" ? [radius, radius, radius, radius] : [...radius]);

/** A pen for one icon at one size. */
export function pen(size: Size = 16, w = 1.5): Pen {
  const k = size / 16;
  const h = w / 2;
  const parts: string[] = [];
  const c = (n: number): number => half(n * k);
  // A value a quarter off the half-pixel grid: 0.25, 0.75, 1.25 and so on.
  const quarter = (n: number): number => Math.round(n * 2 - 0.5) / 2 + 0.25;

  const poly: Pen["poly"] = (points, hole = false) => {
    if (points.length < 3) return;
    const clockwise = area(points) > 0;
    const run = clockwise !== hole ? points : [...points].reverse();
    parts.push(`M${run.map(([x, y]) => `${num(x)} ${num(y)}`).join("L")}Z`);
  };

  const circle: Pen["circle"] = (cx, cy, radius, hole = false) => {
    const sweep = hole ? 0 : 1;
    parts.push(`M${num(cx - radius)} ${num(cy)}A${num(radius)} ${num(radius)} 0 1 ${sweep} ${num(cx + radius)} ${num(cy)}A${num(radius)} ${num(radius)} 0 1 ${sweep} ${num(cx - radius)} ${num(cy)}Z`);
  };

  const rbox: Pen["rbox"] = (xa, ya, xb, yb, radius = 0, hole = false) => {
    // Whichever way round its corners are given: a box drawn backwards would wind the other way, and cut.
    const [x1, x2, y1, y2] = [Math.min(xa, xb), Math.max(xa, xb), Math.min(ya, yb), Math.max(ya, yb)];
    const [tl, tr, br, bl] = four(radius).map((v) => Math.max(0, Math.min(v, (x2 - x1) / 2, (y2 - y1) / 2)));
    const arc = (r: number, x: number, y: number, sweep: 0 | 1): string => (r > 0 ? `A${num(r)} ${num(r)} 0 0 ${sweep} ${num(x)} ${num(y)}` : `L${num(x)} ${num(y)}`);
    if (!hole) parts.push(`M${num(x1 + tl)} ${num(y1)}L${num(x2 - tr)} ${num(y1)}${arc(tr, x2, y1 + tr, 1)}L${num(x2)} ${num(y2 - br)}${arc(br, x2 - br, y2, 1)}L${num(x1 + bl)} ${num(y2)}${arc(bl, x1, y2 - bl, 1)}L${num(x1)} ${num(y1 + tl)}${arc(tl, x1 + tl, y1, 1)}Z`);
    else parts.push(`M${num(x1 + tl)} ${num(y1)}${arc(tl, x1, y1 + tl, 0)}L${num(x1)} ${num(y2 - bl)}${arc(bl, x1 + bl, y2, 0)}L${num(x2 - br)} ${num(y2)}${arc(br, x2, y2 - br, 0)}L${num(x2)} ${num(y1 + tr)}${arc(tr, x2 - tr, y1, 0)}Z`);
  };

  const stroke: Pen["stroke"] = (points, { a = "butt", b = "butt", clip, width = w } = {}) => {
    const hw = width / 2;
    const n = points.length;
    const dir: Point[] = [];
    for (let i = 0; i < n - 1; i++) {
      const dx = points[i + 1][0] - points[i][0];
      const dy = points[i + 1][1] - points[i][1];
      const length = Math.hypot(dx, dy);
      dir.push([dx / length, dy / length]);
    }
    const normal = ([dx, dy]: Point): Point => [-dy, dx];
    // The two edge points at each vertex: where the edges of the lines either side of it meet.
    const side = (sign: 1 | -1): Point[] => {
      const out: Point[] = [];
      for (let i = 0; i < n; i++) {
        const p = points[i];
        if (i === 0 || i === n - 1) {
          const d = dir[i === 0 ? 0 : n - 2];
          const nn = normal(d);
          const mode = i === 0 ? a : b;
          // Run the end past its point, so a cut has something to cut.
          const outward = i === 0 ? -1 : 1;
          const extend = mode === "butt" ? 0 : width * 2;
          out.push([p[0] + sign * hw * nn[0] + outward * extend * d[0], p[1] + sign * hw * nn[1] + outward * extend * d[1]]);
        } else {
          const n1 = normal(dir[i - 1]);
          const n2 = normal(dir[i]);
          const dot = n1[0] * n2[0] + n1[1] * n2[1];
          const scale = (sign * hw) / (1 + dot);
          out.push([p[0] + (n1[0] + n2[0]) * scale, p[1] + (n1[1] + n2[1]) * scale]);
        }
      }
      return out;
    };
    const left = side(1);
    const right = side(-1);
    for (let i = 0; i < n - 1; i++) {
      let quad: Point[] = [left[i], left[i + 1], right[i + 1], right[i]];
      const cut = (mode: End, p: Point, d: Point, outward: 1 | -1): void => {
        if ((mode === "h" || mode === "corner") && Math.abs(d[1]) > 1e-6) quad = clipBy(quad, (q) => (outward * d[1] > 0 ? p[1] - q[1] : q[1] - p[1]));
        if ((mode === "v" || mode === "corner") && Math.abs(d[0]) > 1e-6) quad = clipBy(quad, (q) => (outward * d[0] > 0 ? p[0] - q[0] : q[0] - p[0]));
      };
      if (i === 0) cut(a, points[0], dir[0], -1);
      if (i === n - 2) cut(b, points[n - 1], dir[n - 2], 1);
      if (clip) {
        const { minX, maxX, minY, maxY } = clip;
        if (minX !== undefined) quad = clipBy(quad, (q) => q[0] - minX);
        if (maxX !== undefined) quad = clipBy(quad, (q) => maxX - q[0]);
        if (minY !== undefined) quad = clipBy(quad, (q) => q[1] - minY);
        if (maxY !== undefined) quad = clipBy(quad, (q) => maxY - q[1]);
      }
      poly(quad);
    }
  };

  return {
    size,
    w,
    k,
    axis: quarter(8.25 * k),
    c,
    l: (n) => c(n) + h,
    r: (n) => c(n) - h,
    o: (n) => quarter(n * k),
    u: (n) => n * k,
    pick: (at16, at20, at24) => (size === 16 ? at16 : size === 20 ? at20 : at24),
    poly,
    circle,
    rbox,
    stroke,
    hline: (x1, x2, y, width = w) => rbox(Math.min(x1, x2), y - width / 2, Math.max(x1, x2), y + width / 2),
    vline: (x, y1, y2, width = w) => rbox(x - width / 2, Math.min(y1, y2), x + width / 2, Math.max(y1, y2)),
    rect: (x1, y1, x2, y2) => rbox(x1, y1, x2, y2),
    ring: (cx, cy, outer, width = w) => {
      circle(cx, cy, outer);
      circle(cx, cy, outer - width, true);
    },
    frame: (x1, y1, x2, y2, radius = 0, width = w) => {
      rbox(x1, y1, x2, y2, radius);
      rbox(x1 + width, y1 + width, x2 - width, y2 - width, four(radius).map((v) => Math.max(0, v - width)) as [number, number, number, number], true);
    },
    arc: (cx, cy, radius, from, to, { hole = false, width = w } = {}) => {
      const [ro, ri] = [radius + width / 2, radius - width / 2];
      const at = (rad: number, deg: number): string => `${num(cx + rad * Math.cos((deg * Math.PI) / 180))} ${num(cy + rad * Math.sin((deg * Math.PI) / 180))}`;
      const large = Math.abs(to - from) > 180 ? 1 : 0;
      if (!hole) parts.push(`M${at(ro, from)}A${num(ro)} ${num(ro)} 0 ${large} 1 ${at(ro, to)}L${at(ri, to)}A${num(ri)} ${num(ri)} 0 ${large} 0 ${at(ri, from)}Z`);
      else parts.push(`M${at(ro, from)}L${at(ri, from)}A${num(ri)} ${num(ri)} 0 ${large} 1 ${at(ri, to)}L${at(ro, to)}A${num(ro)} ${num(ro)} 0 ${large} 0 ${at(ro, from)}Z`);
    },
    raw: (d) => {
      parts.push(d);
    },
    d: () => parts.join(""),
  };
}

/** A drawing's path data at a size. */
export function pathOf(draw: Draw, size: Size = 16, w = 1.5): string {
  const p = pen(size, w);
  draw(p);
  return p.d();
}

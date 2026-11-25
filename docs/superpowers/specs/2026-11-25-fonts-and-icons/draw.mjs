// draw.mjs: a pen for icons built on a 16px grid. Every shape is a filled outline, so an icon is one path that fills by
// the nonzero rule: it can be a mask, a canvas path or inline SVG with no stroke to expand. Prototype for project 3.

const num = (n) => String(Math.round(n * 1000) / 1000);

/** Signed area in screen coordinates: positive when the points run clockwise as seen. */
function area(points) {
  let a = 0;
  for (let i = 0; i < points.length; i++) {
    const [x1, y1] = points[i];
    const [x2, y2] = points[(i + 1) % points.length];
    a += x1 * y2 - x2 * y1;
  }
  return a / 2;
}

/** Keeps the part of a polygon where `keep(point) >= 0`, a signed distance to a line. */
function clipBy(points, keep) {
  const out = [];
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    const da = keep(a);
    const db = keep(b);
    if (da >= 0) out.push(a);
    if ((da >= 0) !== (db >= 0)) {
      const t = da / (da - db);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  }
  return out;
}

/**
 * A pen for one icon at one size. Coordinates are given on the 16 grid and scale with the size; the stroke does not.
 * `l(n)` is the centre of a stroke whose left or top edge sits on line n, `r(n)` one whose right or bottom edge does.
 */
export function pen(size = 16, w = 1.5) {
  const k = size / 16;
  const h = w / 2;
  const parts = [];

  const poly = (points, hole = false) => {
    if (points.length < 3) return;
    const clockwise = area(points) > 0;
    const run = clockwise !== hole ? points : [...points].reverse();
    parts.push(`M${run.map(([x, y]) => `${num(x)} ${num(y)}`).join("L")}Z`);
  };

  const circle = (cx, cy, radius, hole = false) => {
    const sweep = hole ? 0 : 1;
    parts.push(`M${num(cx - radius)} ${num(cy)}A${num(radius)} ${num(radius)} 0 1 ${sweep} ${num(cx + radius)} ${num(cy)}A${num(radius)} ${num(radius)} 0 1 ${sweep} ${num(cx - radius)} ${num(cy)}Z`);
  };

  /** A rounded rectangle. `radius` is one number or [top left, top right, bottom right, bottom left]. */
  const rbox = (x1, y1, x2, y2, radius = 0, hole = false) => {
    const [tl, tr, br, bl] = (Array.isArray(radius) ? radius : [radius, radius, radius, radius]).map((v) => Math.max(0, Math.min(v, (x2 - x1) / 2, (y2 - y1) / 2)));
    const arc = (r, x, y, sweep) => (r > 0 ? `A${num(r)} ${num(r)} 0 0 ${sweep} ${num(x)} ${num(y)}` : `L${num(x)} ${num(y)}`);
    if (!hole) {
      parts.push(`M${num(x1 + tl)} ${num(y1)}L${num(x2 - tr)} ${num(y1)}${arc(tr, x2, y1 + tr, 1)}L${num(x2)} ${num(y2 - br)}${arc(br, x2 - br, y2, 1)}L${num(x1 + bl)} ${num(y2)}${arc(bl, x1, y2 - bl, 1)}L${num(x1)} ${num(y1 + tl)}${arc(tl, x1 + tl, y1, 1)}Z`);
    } else {
      parts.push(`M${num(x1 + tl)} ${num(y1)}${arc(tl, x1, y1 + tl, 0)}L${num(x1)} ${num(y2 - bl)}${arc(bl, x1 + bl, y2, 0)}L${num(x2 - br)} ${num(y2)}${arc(br, x2, y2 - br, 0)}L${num(x2)} ${num(y1 + tr)}${arc(tr, x2 - tr, y1, 0)}Z`);
    }
  };

  /**
   * A stroked run of straight lines with sharp joins. Ends: "butt" (square to the line), "h" or "v" (cut level or
   * upright through the end point), "corner" (cut both ways, so the end is a corner on the grid).
   * `clip` trims the whole run: { minX, maxX, minY, maxY }, in real coordinates.
   */
  const stroke = (points, { a = "butt", b = "butt", clip, width = w } = {}) => {
    const hw = width / 2;
    const n = points.length;
    const dir = [];
    for (let i = 0; i < n - 1; i++) {
      const dx = points[i + 1][0] - points[i][0];
      const dy = points[i + 1][1] - points[i][1];
      const len = Math.hypot(dx, dy);
      dir.push([dx / len, dy / len]);
    }
    const normal = ([dx, dy]) => [-dy, dx];
    // The two edge points at each vertex: where the edges of the lines either side of it meet.
    const side = (sign) => {
      const out = [];
      for (let i = 0; i < n; i++) {
        const p = points[i];
        if (i === 0 || i === n - 1) {
          const d = dir[i === 0 ? 0 : n - 2];
          const nn = normal(d);
          const mode = i === 0 ? a : b;
          // Run the end past its point, so a cut has something to cut.
          const out2 = i === 0 ? -1 : 1;
          const extend = mode === "butt" ? 0 : width * 2;
          out.push([p[0] + sign * hw * nn[0] + out2 * extend * d[0], p[1] + sign * hw * nn[1] + out2 * extend * d[1]]);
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
      let quad = [left[i], left[i + 1], right[i + 1], right[i]];
      const cut = (mode, p, d, outward) => {
        if (mode === "h" || mode === "corner") if (Math.abs(d[1]) > 1e-6) quad = clipBy(quad, (q) => (outward * d[1] > 0 ? p[1] - q[1] : q[1] - p[1]));
        if (mode === "v" || mode === "corner") if (Math.abs(d[0]) > 1e-6) quad = clipBy(quad, (q) => (outward * d[0] > 0 ? p[0] - q[0] : q[0] - p[0]));
      };
      if (i === 0) cut(a, points[0], dir[0], -1);
      if (i === n - 2) cut(b, points[n - 1], dir[n - 2], 1);
      if (clip) {
        if (clip.minX !== undefined) quad = clipBy(quad, (q) => q[0] - clip.minX);
        if (clip.maxX !== undefined) quad = clipBy(quad, (q) => clip.maxX - q[0]);
        if (clip.minY !== undefined) quad = clipBy(quad, (q) => q[1] - clip.minY);
        if (clip.maxY !== undefined) quad = clipBy(quad, (q) => clip.maxY - q[1]);
      }
      poly(quad);
    }
  };

  return {
    size,
    w,
    k,
    c: (n) => n * k,
    l: (n) => n * k + h,
    r: (n) => n * k - h,
    poly,
    circle,
    rbox,
    stroke,
    /** A level line between two x, centred on y, with flat ends. */
    hline: (x1, x2, y, width = w) => rbox(Math.min(x1, x2), y - width / 2, Math.max(x1, x2), y + width / 2),
    /** An upright line between two y, centred on x, with flat ends. */
    vline: (x, y1, y2, width = w) => rbox(x - width / 2, Math.min(y1, y2), x + width / 2, Math.max(y1, y2)),
    rect: (x1, y1, x2, y2) => rbox(x1, y1, x2, y2),
    /** A ring whose outer edge has the radius given. */
    ring: (cx, cy, outer, width = w) => {
      circle(cx, cy, outer);
      circle(cx, cy, outer - width, true);
    },
    /** The outline of a rounded box whose outer edges are the bounds given. */
    frame: (x1, y1, x2, y2, radius = 0, width = w) => {
      rbox(x1, y1, x2, y2, radius);
      const inner = (Array.isArray(radius) ? radius : [radius, radius, radius, radius]).map((v) => Math.max(0, v - width));
      rbox(x1 + width, y1 + width, x2 - width, y2 - width, inner, true);
    },
    /**
     * A curved stroke: part of a ring, from one angle to another in degrees, measured clockwise from three o'clock.
     * Its ends are cut square to the curve. `radius` is the middle of the stroke.
     */
    arc: (cx, cy, radius, from, to, { hole = false, width = w } = {}) => {
      const [ro, ri] = [radius + width / 2, radius - width / 2];
      const at = (rad, deg) => `${num(cx + rad * Math.cos((deg * Math.PI) / 180))} ${num(cy + rad * Math.sin((deg * Math.PI) / 180))}`;
      const large = Math.abs(to - from) > 180 ? 1 : 0;
      if (!hole) parts.push(`M${at(ro, from)}A${num(ro)} ${num(ro)} 0 ${large} 1 ${at(ro, to)}L${at(ri, to)}A${num(ri)} ${num(ri)} 0 ${large} 0 ${at(ri, from)}Z`);
      else parts.push(`M${at(ro, from)}L${at(ri, from)}A${num(ri)} ${num(ri)} 0 ${large} 1 ${at(ri, to)}L${at(ro, to)}A${num(ro)} ${num(ro)} 0 ${large} 0 ${at(ro, from)}Z`);
    },
    /** Raw path data, for a shape none of the above makes. It must run clockwise to fill and the other way to cut. */
    raw: (d) => parts.push(d),
    d: () => parts.join(""),
  };
}

/** An icon: a function of a pen. Returns its path data at a size. */
export function pathOf(build, size = 16, w = 1.5) {
  const p = pen(size, w);
  build(p);
  return p.d();
}

/** Inline SVG for an icon's path. */
export function svg(d, size, cls = "") {
  return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" fill="currentColor" aria-hidden="true" class="shrink-0 ${cls}"><path d="${d}"/></svg>`;
}

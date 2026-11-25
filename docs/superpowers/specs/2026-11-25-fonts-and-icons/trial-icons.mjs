// own.mjs: the trial drawings. Each is a function of a pen (draw.mjs), on the 16 grid with a 1.5px stroke.
// Rules they follow: every straight edge on the half-pixel grid, outer edges on whole pixels where the picture
// allows; strokes end in flat cuts, never round caps; joins are sharp; boxes take a 2px outer corner.

/** The axis for a picture with a stroke down its middle: a 1.5px stroke centred here has both edges on the grid. */
const AXIS = 8.25;

export const icons = {
  check: (p) => {
    const { c } = p;
    p.stroke([[c(2), c(8)], [c(6), c(12)], [c(14), c(4)]], { a: "corner", b: "corner", clip: { maxY: c(13) } });
  },

  x: (p) => {
    const { c } = p;
    p.stroke([[c(3), c(3)], [c(13), c(13)]], { a: "corner", b: "corner" });
    p.stroke([[c(13), c(3)], [c(3), c(13)]], { a: "corner", b: "corner" });
  },

  "caret-down": (p) => {
    const { c } = p;
    p.stroke([[c(2.5), c(5.5)], [c(8), c(11)], [c(13.5), c(5.5)]], { a: "corner", b: "corner", clip: { maxY: c(12) } });
  },

  "arrow-right": (p) => {
    const { c, w } = p;
    const y = c(AXIS);
    const tip = c(14) - (w / 2) * Math.SQRT2;
    const reach = c(4.25);
    p.hline(c(2), tip, y);
    p.stroke([[tip - reach, y - reach], [tip, y], [tip - reach, y + reach]], { a: "corner", b: "corner" });
  },

  "magnifying-glass": (p) => {
    const { c } = p;
    p.ring(c(7), c(7), c(5.5));
    p.stroke([[c(10.4), c(10.4)], [c(14.5), c(14.5)]], { b: "corner" });
  },

  copy: (p) => {
    const { c, w } = p;
    const R = 2;
    const r = R - w;
    // The front sheet, low and left.
    p.frame(c(1.5), c(5), c(11), c(14.5), R);
    // The back sheet, high and right, cut 1px clear of the front one.
    const [x1, y1, x2, y2] = [c(5), c(1.5), c(14.5), c(11)];
    const gx = c(12);
    const gy = c(4);
    p.raw(
      `M${x1} ${gy}L${x1} ${y1 + R}A${R} ${R} 0 0 1 ${x1 + R} ${y1}L${x2 - R} ${y1}A${R} ${R} 0 0 1 ${x2} ${y1 + R}L${x2} ${y2 - R}A${R} ${R} 0 0 1 ${x2 - R} ${y2}L${gx} ${y2}L${gx} ${y2 - w}L${x2 - w - r} ${y2 - w}A${r} ${r} 0 0 0 ${x2 - w} ${y2 - w - r}L${x2 - w} ${y1 + w + r}A${r} ${r} 0 0 0 ${x2 - w - r} ${y1 + w}L${x1 + w + r} ${y1 + w}A${r} ${r} 0 0 0 ${x1 + w} ${y1 + w + r}L${x1 + w} ${gy}Z`,
    );
  },

  link: (p) => {
    const { c, w } = p;
    const y1 = c(4.5);
    const y2 = c(12);
    const R = (y2 - y1) / 2;
    const r = R - w;
    const half = (open, centre, sign) => {
      // A half link: a C open towards the middle. `sign` is 1 for the left one, -1 for its mirror.
      const far = sign === 1 ? 0 : 1;
      const near = sign === 1 ? 1 : 0;
      p.raw(`M${open} ${y1}L${centre} ${y1}A${R} ${R} 0 0 ${far} ${centre} ${y2}L${open} ${y2}L${open} ${y2 - w}L${centre} ${y2 - w}A${r} ${r} 0 0 ${near} ${centre} ${y1 + w}L${open} ${y1 + w}Z`);
    };
    half(c(6.5), c(1) + R, 1);
    half(c(9.5), c(15) - R, -1);
    p.hline(c(5.5), c(10.5), c(AXIS));
  },

  file: (p) => {
    const { c, w } = p;
    const R = 2;
    const r = R - w;
    const [x1, y1, x2, y2] = [c(2.5), c(1.5), c(13.5), c(14.5)];
    const fold = c(4);
    const inset = w * Math.SQRT2;
    // The page, its top right corner cut at 45 degrees.
    p.raw(`M${x1 + R} ${y1}L${x2 - fold} ${y1}L${x2} ${y1 + fold}L${x2} ${y2 - R}A${R} ${R} 0 0 1 ${x2 - R} ${y2}L${x1 + R} ${y2}A${R} ${R} 0 0 1 ${x1} ${y2 - R}L${x1} ${y1 + R}A${R} ${R} 0 0 1 ${x1 + R} ${y1}Z`);
    p.raw(`M${x1 + w + r} ${y1 + w}A${r} ${r} 0 0 0 ${x1 + w} ${y1 + w + r}L${x1 + w} ${y2 - w - r}A${r} ${r} 0 0 0 ${x1 + w + r} ${y2 - w}L${x2 - w - r} ${y2 - w}A${r} ${r} 0 0 0 ${x2 - w} ${y2 - w - r}L${x2 - w} ${y1 + fold + inset - w}L${x2 - fold - inset + w} ${y1 + w}Z`);
    // The fold, solid.
    p.poly([[x2 - fold, y1], [x2, y1 + fold], [x2 - fold, y1 + fold]]);
  },

  trash: (p) => {
    const { c, w } = p;
    // The handle, the lid, the can and its two ribs.
    p.frame(c(5.5), c(1), c(10.5), c(5), [1.5, 1.5, 0, 0]);
    p.rect(c(1.5), c(3.5), c(14.5), c(3.5) + w);
    p.frame(c(3), c(3.5), c(13), c(14.5), [0, 0, 2, 2]);
    p.vline(p.l(6), c(7), c(12));
    p.vline(p.r(10), c(7), c(12));
  },

  gear: (p) => {
    const { c } = p;
    const cx = c(8);
    const cy = c(8);
    // A ring with six wide teeth, and the hub as a second ring.
    p.ring(cx, cy, c(5.25));
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 + Math.PI / 6;
      const [ux, uy] = [Math.cos(a), Math.sin(a)];
      const [nx, ny] = [-uy, ux];
      const at = (radial, across) => [cx + ux * radial + nx * across, cy + uy * radial + ny * across];
      p.poly([at(c(4.9), c(1.75)), at(c(7), c(1.25)), at(c(7), c(-1.25)), at(c(4.9), c(-1.75))]);
    }
    p.ring(cx, cy, c(2.25));
  },

  warning: (p) => {
    const { c, w } = p;
    const x = c(AXIS);
    const [apex, base, half] = [c(2.1), c(14.5) - w / 2, c(6.5)];
    const mid = [x, base];
    p.stroke([mid, [x - half, base], [x, apex], [x + half, base], mid], { clip: { minX: x - c(7.25), maxX: x + c(7.25), minY: c(1), maxY: c(14.5) } });
    p.vline(x, c(6.5), c(9.5));
    p.rect(x - w / 2, c(10.5), x + w / 2, c(12));
  },

  lock: (p) => {
    const { c, w } = p;
    const x = c(AXIS);
    const [bx1, by1, bx2, by2] = [x - c(5.75), c(6.5), x + c(5.75), c(14.5)];
    p.frame(bx1, by1, bx2, by2, 2);
    const R = c(3.25);
    const r = R - w;
    const top = c(1) + R;
    p.raw(`M${x - R} ${by1}L${x - R} ${top}A${R} ${R} 0 0 1 ${x + R} ${top}L${x + R} ${by1}L${x + r} ${by1}L${x + r} ${top}A${r} ${r} 0 0 0 ${x - r} ${top}L${x - r} ${by1}Z`);
    p.rect(x - w / 2, c(10), x + w / 2, c(11.5));
  },
};

/** Phosphor's name for each trial icon: the same, since an own drawing takes over its name. */
export const TRIAL = ["check", "x", "caret-down", "arrow-right", "magnifying-glass", "copy", "link", "file", "trash", "gear", "warning", "lock"];

// extras.mjs: samples of the icons no library has. The nine fruits in the set's own outline, and the Bruh's faces
// as one-color 16px icons. Throwaway sketches for the design's sign-off.
const AXIS = 8.25;
const TAU = Math.PI * 2;
const polar = (cx, cy, radius, turn) => [cx + radius * Math.cos(turn * TAU), cy + radius * Math.sin(turn * TAU)];

/** A stem: a short upright stroke on the axis, and a leaf to its right when asked for. */
function stem(p, top, bottom, leaf = false) {
  const { c } = p;
  p.vline(c(AXIS), c(top), c(bottom));
  if (leaf) p.stroke([[c(AXIS), c(top + 1.5)], [c(AXIS + 3.25), c(top - 0.25)]], { b: "corner" });
}

export const fruits = {
  lychee: (p) => {
    const { c, w } = p;
    const [cx, cy] = [c(8.25), c(9.25)];
    // A rough skin: a round body with a ring of bumps on its edge.
    p.circle(cx, cy, c(4.6));
    for (let i = 0; i < 11; i++) p.circle(...polar(cx, cy, c(4.4), i / 11 + 0.02), c(1.15));
    p.circle(cx, cy, c(5.25) - w, true);
    stem(p, 1, 4, true);
  },

  persimmon: (p) => {
    const { c } = p;
    // Squat, with a four-pointed calyx sitting on top.
    p.frame(c(1.5), c(5), c(15), c(14.5), 4.5 * p.k);
    const [x, y] = [c(AXIS), c(5.5)];
    p.poly([[x - c(4), y], [x - c(1), y - c(1)], [x, y - c(3.5)], [x + c(1), y - c(1)], [x + c(4), y], [x + c(1), y + c(1)], [x, y + c(2.5)], [x - c(1), y + c(1)]]);
  },

  durian: (p) => {
    const { c, w } = p;
    const [cx, cy] = [c(8.25), c(9.25)];
    // Taller than wide, with a saw edge of thorns, a thick stem, and three thorns on its face.
    const spikes = 13;
    const outline = [];
    for (let i = 0; i < spikes * 2; i++) {
      const radius = i % 2 === 0 ? 1 : 0.8;
      const turn = i / (spikes * 2) - 0.25;
      outline.push([cx + c(5.75) * radius * Math.cos(turn * TAU), cy + c(6.25) * radius * Math.sin(turn * TAU)]);
    }
    p.poly(outline);
    const inner = [];
    for (let i = 0; i < 32; i++) inner.push([cx + (c(4.6) - w) * Math.cos((i / 32) * TAU), cy + (c(5) - w) * Math.sin((i / 32) * TAU)]);
    p.poly(inner, true);
    p.rect(cx - c(1), c(0.5), cx + c(1), c(3.5));
    const thorn = (x, y) => p.poly([[cx + c(x - 1), cy + c(y + 0.9)], [cx + c(x), cy + c(y - 0.9)], [cx + c(x + 1), cy + c(y + 0.9)]]);
    thorn(0, -1.75);
    thorn(-1.5, 1);
    thorn(1.5, 1);
  },

  pandan: (p) => {
    const { c } = p;
    const base = [c(AXIS), c(15)];
    // Three blades from one foot, each a long pointed leaf.
    const blade = (tipX, tipY, belly) => {
      const [bx, by] = base;
      const [dx, dy] = [tipX - bx, tipY - by];
      const len = Math.hypot(dx, dy);
      const [nx, ny] = [-dy / len, dx / len];
      const mid = [bx + dx * 0.45, by + dy * 0.45];
      p.poly([[bx - nx * c(0.75), by - ny * c(0.75)], [mid[0] - nx * belly, mid[1] - ny * belly], [tipX, tipY], [mid[0] + nx * belly, mid[1] + ny * belly], [bx + nx * c(0.75), by + ny * c(0.75)]]);
    };
    blade(c(AXIS), c(1), c(1.5));
    blade(c(2), c(4.5), c(1.4));
    blade(c(14.5), c(4.5), c(1.4));
  },

  blueberry: (p) => {
    const { c } = p;
    const [cx, cy] = [c(8), c(8.5)];
    p.ring(cx, cy, c(6));
    // The crown: a small five-pointed star near the top.
    const star = [];
    for (let i = 0; i < 10; i++) star.push(polar(cx, cy - c(1.75), i % 2 === 0 ? c(2.5) : c(1.05), i / 10 - 0.25));
    p.poly(star);
  },

  mangosteen: (p) => {
    const { c } = p;
    const [cx, cy] = [c(8.25), c(9.25)];
    p.ring(cx, cy, c(5.25));
    // A cap of rounded sepals and a thick stem.
    for (const dx of [-2.75, 0, 2.75]) p.circle(cx + c(dx), c(4.75), c(1.6));
    p.rect(cx - c(1), c(1.25), cx + c(1), c(4.5));
  },

  dragonfruit: (p) => {
    const { c, w } = p;
    const [cx, cy] = [c(8.25), c(9.75)];
    // An oval with a crown of three flames, and a scale lifting off each side.
    const oval = (rx, ry, hole) => {
      const points = [];
      for (let i = 0; i < 40; i++) points.push([cx + rx * Math.cos((i / 40) * TAU), cy + ry * Math.sin((i / 40) * TAU)]);
      p.poly(points, hole);
    };
    oval(c(4.5), c(5.25), false);
    oval(c(4.5) - w, c(5.25) - w, true);
    const leaf = (points) => p.poly(points.map(([x, y]) => [cx + c(x), cy + c(y)]));
    leaf([[-1.1, -4.6], [0, -9], [1.1, -4.6]]);
    leaf([[-3.3, -3.4], [-4.75, -7.5], [-1.2, -4.9]]);
    leaf([[3.3, -3.4], [4.75, -7.5], [1.2, -4.9]]);
    leaf([[-4.2, 1.6], [-7.25, -1.75], [-4.4, -1]]);
    leaf([[4.2, 1.6], [7.25, -1.75], [4.4, -1]]);
  },

  rambutan: (p) => {
    const { c } = p;
    const [cx, cy] = [c(8), c(8)];
    p.ring(cx, cy, c(4));
    // Soft spines: bent hairs that all sweep the same way.
    const hairs = 10;
    for (let i = 0; i < hairs; i++) {
      const turn = i / hairs + 0.02;
      p.stroke([polar(cx, cy, c(3.6), turn), polar(cx, cy, c(5.5), turn + 0.02), polar(cx, cy, c(7.25), turn + 0.075)], { width: 1.15 });
    }
  },

  longan: (p) => {
    const { c } = p;
    const [cx, cy] = [c(8.25), c(9.25)];
    // The dragon's eye: a thin skin, and the dark seed showing through.
    p.ring(cx, cy, c(5.25));
    p.circle(cx, cy, c(2));
    stem(p, 1, 4.25, true);
  },
};

/** The Bruh at 16px in one color: a disc, with the face cut out of it. Faces sit a little right of centre, as the logo's does. */
const face = (draw) => (p) => {
  const { c } = p;
  p.circle(c(8), c(8), c(7));
  draw(p, {
    eye: (x, y = 5.5) => p.rbox(c(x), c(y), c(x + 2.5), c(y + 1.5), 0.75 * p.k, true),
    mouth: (x1 = 4.75, x2 = 11.75, y = 10) => p.rbox(c(x1), c(y), c(x2), c(y + 1.5), 0.75 * p.k, true),
  });
};

export const faces = {
  bruh: face((p, f) => { f.eye(4); f.eye(9.75); f.mouth(); }),
  "bruh-happy": face((p, f) => { f.eye(4); f.eye(9.75); p.arc(p.c(8.25), p.c(7.25), p.c(4), 25, 155, { hole: true }); }),
  "bruh-sad": face((p, f) => { f.eye(4); f.eye(9.75); p.arc(p.c(8.25), p.c(14.25), p.c(4), 205, 335, { hole: true }); }),
  "bruh-surprised": face((p) => { const { c } = p; p.circle(c(5.25), c(6.25), c(1.25), true); p.circle(c(11), c(6.25), c(1.25), true); p.circle(c(8.25), c(10.75), c(1.5), true); }),
  "bruh-wink": face((p, f) => { f.eye(4); p.arc(p.c(11), p.c(7.5), p.c(1.75), 200, 340, { hole: true }); f.mouth(); }),
  "bruh-asleep": face((p, f) => { p.arc(p.c(5.25), p.c(5), p.c(1.75), 20, 160, { hole: true }); p.arc(p.c(11), p.c(5), p.c(1.75), 20, 160, { hole: true }); f.mouth(6.5, 10); }),
  "bruh-dead": face((p, f) => {
    const { c } = p;
    for (const x of [5.25, 11]) {
      const cross = (dx) => {
        const quad = [[c(x - 1.5 * dx) - 0.55, c(4.75)], [c(x - 1.5 * dx) + 0.55, c(4.75)], [c(x + 1.5 * dx) + 0.55, c(7.75)], [c(x + 1.5 * dx) - 0.55, c(7.75)]];
        p.poly(quad, true);
      };
      cross(1); cross(-1);
    }
    f.mouth();
  }),
};

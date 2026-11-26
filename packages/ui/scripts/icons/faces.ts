/**
 * The Bruh's faces: a solid disc with the face cut out of it, as the logo is a solid. The face sits a little right of
 * centre, as the logo's does. A face holds at any size, so one can stand in an empty state at 40px.
 *
 * What is cut out is small: an eye is two or three pixels. So each part is set on the pixels of its size by hand, and
 * what is too small to curve at 16 is drawn there in straight slants.
 */
import type { Draw, Pen } from "./pen.ts";

type Point = readonly [number, number];
/** The left eye or the right. */
type Side = -1 | 1;

interface Features {
  /** An open eye: a flat pill. */
  eye(side: Side): void;
  /** A shut eye: an arch, or a bowl when `down`. */
  shut(side: Side, down?: boolean): void;
  /** A crossed-out eye. */
  cross(side: Side): void;
  /** An eye opened wide: a round hole. */
  wide(side: Side): void;
  /** The flat mouth, reaching `half` to either side of the middle, on the 16 grid. */
  mouth(half?: number): void;
  /** The flat mouth with its right end turned up. */
  smirk(): void;
  /** The middle of the face. */
  readonly middle: number;
  /** How tall a flat part is: a stroke at 16, and it grows with the face. */
  readonly tall: number;
}

/** A face: the disc, and whatever `draw` cuts out of it. */
function face(draw: (p: Pen, f: Features) => void): Draw {
  return (p) => {
    const { c, size, pick } = p;
    p.circle(size / 2, size / 2, c(7));
    const tall = c(1.5);
    const middle = c(8.5);
    const pill = (x1: number, y: number, x2: number): void => p.rbox(x1, y, x2, y + tall, tall / 2, true);
    // An open eye is 2.5 by 1.5 at 16. The two are the same distance from the middle.
    const [wide, top] = [c(2.5), c(5.5)];
    const apart = pick(2.75, 3.5, 4);
    // An eye that is not a pill is a few pixels across, and sits on the pixels of its size: its middle on a pixel's
    // middle when it is an odd number of pixels wide, and on a line when it is even.
    const spot = pick(3, 4, 5);
    const spotAt = (side: Side): Point => [middle + side * pick(3, 3.5, 4.5), pick(6.5, 8, 9.5)];
    draw(p, {
      middle,
      tall,
      eye: (side) => pill(middle + side * apart - wide / 2, top, middle + side * apart + wide / 2),
      mouth: (half = 3.5) => pill(middle - c(half), c(10), middle + c(half)),
      smirk: () => {
        // The mouth runs flat from its left end to a knee, and from there a quarter of a ring carries it up. It is
        // one outline, run the way that cuts.
        const [left, y1, y2, knee, radius] = [middle - c(3.5), c(10), c(10) + tall, middle + pick(1.5, 2, 2.5), pick(2.25, 2.5, 3.25)];
        const [cap, outer, inner, level] = [tall / 2, radius + tall / 2, radius - tall / 2, c(10) + tall / 2 - radius];
        p.raw(`M${left + cap} ${y1}A${cap} ${cap} 0 0 0 ${left + cap} ${y2}L${knee} ${y2}A${outer} ${outer} 0 0 0 ${knee + outer} ${level}L${knee + inner} ${level}A${inner} ${inner} 0 0 1 ${knee} ${y1}Z`);
      },
      shut: (side, down = false) => {
        const x = middle + side * pick(3, 3.5, 4);
        if (size === 16) {
          // Too small to curve: a chevron of two slants, each through the middles of its pixels. It is one outline,
          // since two holes laid over each other would fill where they meet.
          const [y, flip, reach, thick] = [down ? 6.5 : 5.5, down ? -1 : 1, 1.5, 0.6];
          p.poly([[x, y - flip * thick], [x + reach + thick, y + flip * reach], [x + reach - thick, y + flip * reach], [x, y + flip * thick], [x - reach + thick, y + flip * reach], [x - reach - thick, y + flip * reach]], true);
          return;
        }
        // Half a ring, thinner than an open eye is tall, so the hollow under it shows. An arch stands on the line an
        // open eye stands on, and a bowl hangs from a line a pixel above it.
        const [radius, width] = pick([0, 0], [1.5, 1], [2.25, 1.5]);
        if (down) p.arc(x, pick(5, 7, 8), radius, 0, 180, { hole: true, width });
        else p.arc(x, pick(7, 9, 11), radius, 180, 360, { hole: true, width });
      },
      cross: (side) => {
        const [x, y] = spotAt(side);
        const [s, t] = [spot / 2, pick(0.5, 0.6, 0.7)];
        // Two slants corner to corner, as one outline.
        const outline: Point[] = [[-s, -s], [-s + t, -s], [0, -t], [s - t, -s], [s, -s], [s, -s + t], [t, 0], [s, s - t], [s, s], [s - t, s], [0, t], [-s + t, s], [-s, s], [-s, s - t], [-t, 0], [-s, -s + t]];
        p.poly(outline.map(([dx, dy]): Point => [x + dx, y + dy]), true);
      },
      wide: (side) => p.circle(...spotAt(side), spot / 2, true),
    });
  };
}

export const FACES: Record<string, Draw> = {
  bruh: face((_, f) => {
    f.eye(-1);
    f.eye(1);
    f.mouth();
  }),

  "bruh-happy": face((p, f) => {
    f.eye(-1);
    f.eye(1);
    p.arc(f.middle, p.c(7.5), p.u(4), 25, 155, { hole: true, width: f.tall });
  }),

  "bruh-sad": face((p, f) => {
    f.eye(-1);
    f.eye(1);
    p.arc(f.middle, p.c(14.5), p.u(4), 205, 335, { hole: true, width: f.tall });
  }),

  "bruh-surprised": face((p, f) => {
    f.wide(-1);
    f.wide(1);
    // The mouth is round too, and a little larger than an eye.
    p.circle(f.middle, p.pick(10.5, 13.5, 16), p.pick(1.75, 2.5, 3), true);
  }),

  // A wink changes one eye, which at 16 is two pixels of difference. The mouth turns up on that side, so the face
  // is told from the plain one at a glance.
  "bruh-wink": face((_, f) => {
    f.eye(-1);
    f.shut(1);
    f.smirk();
  }),

  "bruh-asleep": face((_, f) => {
    f.shut(-1, true);
    f.shut(1, true);
    f.mouth(1.5);
  }),

  "bruh-dead": face((_, f) => {
    f.cross(-1);
    f.cross(1);
    f.mouth();
  }),
};

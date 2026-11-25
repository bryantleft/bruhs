/** An easing as a picture: the theme's `cubic-bezier()` as an SVG path in a square, time across and progress up. */

export type Curve = readonly [x1: number, y1: number, x2: number, y2: number];

/** The four numbers of a `cubic-bezier()`. Anything else can't be drawn as one curve, so it stops here by name. */
export function parseCurve(value: string): Curve {
  const numbers = value.match(/^cubic-bezier\(\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*\)$/);
  if (!numbers) throw new Error(`"${value}" is not a cubic-bezier() with four numbers, so it can't be drawn as a curve.`);
  return [Number(numbers[1]), Number(numbers[2]), Number(numbers[3]), Number(numbers[4])];
}

const trim = (value: number): string => String(Number(value.toFixed(2)));

/** The curve from the bottom left of a square to its top right. An overshoot rises above the square. */
export function curvePath([x1, y1, x2, y2]: Curve, size: number): string {
  const x = (value: number) => trim(value * size);
  const y = (value: number) => trim(size - value * size);
  return `M0,${trim(size)} C${x(x1)},${y(y1)} ${x(x2)},${y(y2)} ${trim(size)},0`;
}

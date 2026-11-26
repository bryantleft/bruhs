/**
 * Reads path data the way a browser fills it, for the tests of Bruhs' own drawings: which pixels a drawing inks, and
 * which of its straight edges show. It understands what the pen writes: M, L, A and Z, in absolute coordinates.
 */

export type Point = readonly [number, number];

export interface Outline {
  /** Each closed run of the path as points, its arcs flattened to short chords. */
  runs: Point[][];
  /** Each straight line the path was written with, as given: an arc's chords are not among them. */
  lines: [Point, Point][];
}

/** The points of an arc from one place to another, as SVG gives an arc: by its radii, flags and end. */
function arcPoints(from: Point, rx: number, ry: number, large: boolean, sweep: boolean, to: Point): Point[] {
  const [x1, y1] = from;
  const [x2, y2] = to;
  if (rx === 0 || ry === 0 || (x1 === x2 && y1 === y2)) return [to];
  // The centre, from the end points (the pen never turns an arc, so there is no rotation to undo).
  const dx = (x1 - x2) / 2;
  const dy = (y1 - y2) / 2;
  const grow = Math.max(1, Math.sqrt((dx * dx) / (rx * rx) + (dy * dy) / (ry * ry)));
  const [a, b] = [rx * grow, ry * grow];
  const over = Math.max(0, a * a * b * b - a * a * dy * dy - b * b * dx * dx);
  const scale = (large !== sweep ? 1 : -1) * Math.sqrt(over / (a * a * dy * dy + b * b * dx * dx));
  const cx = (scale * a * dy) / b + (x1 + x2) / 2;
  const cy = (-scale * b * dx) / a + (y1 + y2) / 2;
  const start = Math.atan2((y1 - cy) / b, (x1 - cx) / a);
  let turn = Math.atan2((y2 - cy) / b, (x2 - cx) / a) - start;
  if (sweep && turn < 0) turn += Math.PI * 2;
  if (!sweep && turn > 0) turn -= Math.PI * 2;
  const steps = Math.max(8, Math.ceil(Math.abs(turn) / (Math.PI / 48)));
  return Array.from({ length: steps }, (_, i) => {
    const at = start + (turn * (i + 1)) / steps;
    return i === steps - 1 ? to : ([cx + a * Math.cos(at), cy + b * Math.sin(at)] as const);
  });
}

/** A path's closed runs and its straight lines. Throws on a command the pen does not write. */
export function outline(d: string): Outline {
  const runs: Point[][] = [];
  const lines: [Point, Point][] = [];
  let run: Point[] = [];
  let at: Point = [0, 0];
  for (const [, command, rest] of d.matchAll(/([A-Za-z])([^A-Za-z]*)/g)) {
    const n = rest.match(/-?\d*\.?\d+(?:e-?\d+)?/g)?.map(Number) ?? [];
    if (command === "M") {
      if (run.length) runs.push(run);
      at = [n[0], n[1]];
      run = [at];
    } else if (command === "L") {
      const to: Point = [n[0], n[1]];
      lines.push([at, to]);
      run.push(to);
      at = to;
    } else if (command === "A") {
      const to: Point = [n[5], n[6]];
      run.push(...arcPoints(at, n[0], n[1], n[3] === 1, n[4] === 1, to));
      at = to;
    } else if (command === "Z") {
      if (run.length > 1 && (run[0][0] !== at[0] || run[0][1] !== at[1])) lines.push([at, run[0]]);
      if (run.length) runs.push(run);
      at = run[0] ?? at;
      run = [];
    } else throw new Error(`A drawing holds the command ${command}, which the pen does not write.`);
  }
  if (run.length) runs.push(run);
  return { runs, lines };
}

/** How many times the runs wind round a point: not zero is ink, by the rule a mask and a canvas both fill by. */
export function winding(runs: readonly (readonly Point[])[], x: number, y: number): number {
  let turns = 0;
  for (const run of runs) {
    for (let i = 0; i < run.length; i++) {
      const [x1, y1] = run[i];
      const [x2, y2] = run[(i + 1) % run.length];
      if (y1 <= y !== y2 <= y) {
        const crossing = x1 + ((y - y1) / (y2 - y1)) * (x2 - x1);
        if (crossing > x) turns += y2 > y1 ? 1 : -1;
      }
    }
  }
  return turns;
}

/** The area a run encloses, positive when it runs clockwise on a screen. */
export function areaOf(run: readonly Point[]): number {
  let total = 0;
  for (let i = 0; i < run.length; i++) {
    const [x1, y1] = run[i];
    const [x2, y2] = run[(i + 1) % run.length];
    total += x1 * y2 - x2 * y1;
  }
  return total / 2;
}

export interface Ink {
  width: number;
  height: number;
  /** The share of a pixel that is inked, from 0 to 1. */
  at(x: number, y: number): number;
  /** Every pixel's share, row by row. */
  cover: Float32Array;
}

/**
 * The ink of a drawing on a canvas: `box` is the grid it was drawn on and `pixels` how many pixels across it is shown.
 * Each pixel is sampled `samples` times each way.
 */
export function inked(d: string, box: number, pixels = box, samples = 8): Ink {
  const { runs } = outline(d);
  const scale = pixels / box;
  const cover = new Float32Array(pixels * pixels);
  const edges = runs.flatMap((run) => run.map((from, i) => [from, run[(i + 1) % run.length]] as const));
  for (let row = 0; row < pixels * samples; row++) {
    const y = (row + 0.5) / samples / scale;
    // Where this line of samples crosses the outline, and which way each crossing winds.
    const crossings: [number, number][] = [];
    for (const [[x1, y1], [x2, y2]] of edges) if (y1 <= y !== y2 <= y) crossings.push([x1 + ((y - y1) / (y2 - y1)) * (x2 - x1), y2 > y1 ? 1 : -1]);
    crossings.sort((a, b) => a[0] - b[0]);
    let next = 0;
    let turns = 0;
    for (let column = 0; column < pixels * samples; column++) {
      const x = (column + 0.5) / samples / scale;
      while (next < crossings.length && crossings[next][0] <= x) turns += crossings[next++][1];
      if (turns !== 0) cover[Math.floor(row / samples) * pixels + Math.floor(column / samples)] += 1 / (samples * samples);
    }
  }
  return { width: pixels, height: pixels, cover, at: (x, y) => cover[y * pixels + x] };
}

/** The share of inked pixels two drawings do not have in common: 0 for the same picture, 1 for two that never meet. */
export function apart(a: Ink, b: Ink, threshold = 0.5): number {
  let both = 0;
  let either = 0;
  for (let i = 0; i < a.cover.length; i++) {
    const [inA, inB] = [a.cover[i] >= threshold, b.cover[i] >= threshold];
    if (inA && inB) both++;
    if (inA || inB) either++;
  }
  return either === 0 ? 0 : 1 - both / either;
}

/** A drawing sampled finely: `fine` samples to a pixel each way, 1 where there is ink. */
export function sampled(d: string, size: number, fine = 16): { cells: Uint8Array; across: number; fine: number } {
  const { runs } = outline(d);
  const across = size * fine;
  const cells = new Uint8Array(across * across);
  const edges = runs.flatMap((run) => run.map((from, i) => [from, run[(i + 1) % run.length]] as const));
  for (let row = 0; row < across; row++) {
    const y = (row + 0.5) / fine;
    const crossings: [number, number][] = [];
    for (const [[x1, y1], [x2, y2]] of edges) if (y1 <= y !== y2 <= y) crossings.push([x1 + ((y - y1) / (y2 - y1)) * (x2 - x1), y2 > y1 ? 1 : -1]);
    crossings.sort((a, b) => a[0] - b[0]);
    let next = 0;
    let turns = 0;
    for (let column = 0; column < across; column++) {
      const x = (column + 0.5) / fine;
      while (next < crossings.length && crossings[next][0] <= x) turns += crossings[next++][1];
      if (turns !== 0) cells[row * across + column] = 1;
    }
  }
  return { cells, across, fine };
}

/**
 * The gaps a standard screen would smear. A gap is ground between two pieces of ink along a row or a column. One that
 * is under 1.5px and holds no whole pixel paints as two grey rows with no clear one between them, and the two parts
 * read as joined. Only a gap that runs straight for a pixel or more counts: a slant has no pixel to clear.
 */
export function smears(d: string, size: number): string[] {
  const { cells, across, fine } = sampled(d, size);
  const found: string[] = [];
  for (const upright of [false, true]) {
    // Each gap by where it starts and how long it is, with the lines of samples that have it.
    const gaps = new Map<string, number[]>();
    for (let line = 0; line < across; line++) {
      let inkEnd = -1;
      let from = -1;
      for (let i = 0; i < across; i++) {
        const ink = upright ? cells[i * across + line] : cells[line * across + i];
        if (ink) {
          if (from >= 0 && i - from < 1.5 * fine) {
            const key = `${from}|${i - from}`;
            if (!gaps.has(key)) gaps.set(key, []);
            gaps.get(key)?.push(line);
          }
          from = -1;
          inkEnd = i + 1;
        } else if (inkEnd === i && inkEnd > 0) from = i;
      }
    }
    for (const [key, lines] of gaps) {
      const [from, length] = key.split("|").map(Number);
      // A whole pixel inside the gap is a clear row or column on any screen.
      if (Math.floor((from + length) / fine + 1e-9) - Math.ceil(from / fine - 1e-9) >= 1) continue;
      let longest = 1;
      let run = 1;
      for (let i = 1; i < lines.length; i++) {
        run = lines[i] === lines[i - 1] + 1 ? run + 1 : 1;
        longest = Math.max(longest, run);
      }
      if (longest >= fine) found.push(`a ${length / fine}px gap from ${from / fine} to ${(from + length) / fine}, ${upright ? "between two level edges" : "between two upright edges"}`);
    }
  }
  return found;
}

/**
 * How many separate pieces of ink a drawing has, and how many hollows its ink closes off. A speck under a quarter of
 * a pixel is not counted: two outlines that meet leave slivers no screen shows.
 */
export function shapeOf(d: string, size: number): [pieces: number, hollows: number] {
  const { cells, across, fine } = sampled(d, size);
  const seen = new Uint8Array(cells.length);
  const least = (fine * fine) / 4;
  let [pieces, hollows] = [0, 0];
  const stack: number[] = [];
  for (let start = 0; start < cells.length; start++) {
    if (seen[start]) continue;
    const ink = cells[start];
    let area = 0;
    let open = false;
    seen[start] = 1;
    stack.push(start);
    while (stack.length) {
      const at = stack.pop() as number;
      area += 1;
      const [x, y] = [at % across, Math.floor(at / across)];
      if (x === 0 || y === 0 || x === across - 1 || y === across - 1) open = true;
      for (const next of [x > 0 ? at - 1 : -1, x < across - 1 ? at + 1 : -1, y > 0 ? at - across : -1, y < across - 1 ? at + across : -1]) {
        if (next >= 0 && !seen[next] && cells[next] === ink) {
          seen[next] = 1;
          stack.push(next);
        }
      }
    }
    if (area < least) continue;
    if (ink) pieces += 1;
    else if (!open) hollows += 1;
  }
  return [pieces, hollows];
}

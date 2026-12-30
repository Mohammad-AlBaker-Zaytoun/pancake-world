import { rng, TAU } from './random';

export type Pt = [x: number, y: number];

/** Pairs up a flat list: pts([0, 0, 10, 5]) is [[0, 0], [10, 5]]. */
export function pts(flat: number[]): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < flat.length; i += 2) out.push([flat[i], flat[i + 1]]);
  return out;
}

/** An ellipse drawn by a hand that is not quite steady. `amp` says how unsteady. */
export function blob(x: number, y: number, rx: number, ry = rx, amp = 0.02, seed = 1, rot = 0, n = 72): Pt[] {
  const random = rng(seed * 7919);
  const waves: [k: number, size: number, phase: number][] = [];
  for (let k = 2; k < 7; k++) waves.push([k, ((random() - 0.5) * 4 * amp) / Math.sqrt(k), random() * TAU]);
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  const out: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    let m = 1;
    for (const [k, size, phase] of waves) m += size * Math.sin(k * a + phase);
    const px = Math.cos(a) * rx * m;
    const py = Math.sin(a) * ry * m;
    out.push([x + px * c - py * s, y + px * s + py * c]);
  }
  return out;
}

/** A rectangle with round corners and slightly wavy sides, around its middle. */
export function box(
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  amp = 1.2,
  seed = 1,
  rot = 0
): Pt[] {
  const outline: Pt[] = [];
  const corners = [
    [w / 2 - radius, -h / 2 + radius, -Math.PI / 2],
    [w / 2 - radius, h / 2 - radius, 0],
    [-w / 2 + radius, h / 2 - radius, Math.PI / 2],
    [-w / 2 + radius, -h / 2 + radius, Math.PI]
  ];
  for (const [cx, cy, from] of corners) {
    for (let i = 0; i <= 6; i++) {
      const a = from + ((i / 6) * Math.PI) / 2;
      outline.push([cx + Math.cos(a) * radius, cy + Math.sin(a) * radius]);
    }
  }
  const even = resample(outline, true, Math.max(6, (w + h) / 60));
  const random = rng(seed * 31);
  const p1 = random() * 9;
  const p2 = random() * 9;
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  return even.map(([a, b], i): Pt => {
    const t = (i / even.length) * TAU;
    const off = 0.7 * amp * (Math.sin(t * 5 + p1) + 0.6 * Math.sin(t * 11 + p2));
    return [x + (a + off) * c - (b + off) * s, y + (a + off) * s + (b + off) * c];
  });
}

/** The same outline with points at an even distance. */
export function resample(points: Pt[], closed: boolean, step: number): Pt[] {
  const src = closed ? [...points, points[0]] : points;
  const out: Pt[] = [src[0]];
  let need = step;
  for (let i = 1; i < src.length; i++) {
    let [x0, y0] = src[i - 1];
    const [x1, y1] = src[i];
    let left = Math.hypot(x1 - x0, y1 - y0);
    while (left >= need) {
      const t = need / left;
      x0 += (x1 - x0) * t;
      y0 += (y1 - y0) * t;
      out.push([x0, y0]);
      left -= need;
      need = step;
    }
    need -= left;
  }
  if (!closed) out.push(src[src.length - 1]);
  return out;
}

/** A smooth line through the points (Catmull-Rom), `n` steps from one to the next. */
export function curve(points: Pt[], n = 14): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i - 1] ?? points[i];
    const b = points[i];
    const c = points[i + 1];
    const d = points[i + 2] ?? c;
    for (let j = 0; j < n; j++) {
      const t = j / n;
      const at = (k: 0 | 1) =>
        0.5 *
        (2 * b[k] +
          (c[k] - a[k]) * t +
          (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t +
          (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
      out.push([at(0), at(1)]);
    }
  }
  out.push(points[points.length - 1]);
  return out;
}

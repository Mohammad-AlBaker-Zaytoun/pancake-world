import { makeCanvas, type AnyCanvas, type Ctx } from './canvas';
import { rng, TAU } from './random';
import { blob, curve, resample, type Pt } from './shapes';

/*
 * The illustrator's hand. Every object on the table is made with these few tools:
 * flat gouache shapes, pencil hatching, and one brown ink line that swells and thins.
 */

export type { Ctx };
export const INK = '#4a2217';

export function trace(g: Ctx, p: Pt[]): void {
  g.beginPath();
  p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
}

export function fill(g: Ctx, p: Pt[], color: string, alpha = 1): void {
  g.save();
  g.globalAlpha *= alpha;
  g.fillStyle = color;
  trace(g, p);
  g.fill();
  g.restore();
}

/** The shadow a thing on the table throws, down and to the right. */
export function cast(g: Ctx, p: Pt[], dx = 14, dy = 19, alpha = 0.3): void {
  fill(
    g,
    p.map(([x, y]): Pt => [x + dx, y + dy]),
    '#27407c',
    alpha
  );
}

export interface InkStyle {
  /** Width. */
  w?: number;
  /** Colour. */
  c?: string;
  /** Opacity. */
  a?: number;
  /** Share of a closed line that is left open, 0 to 1. */
  gap?: number;
  closed?: boolean;
  seed?: number;
}

export function ink(
  g: Ctx,
  p: Pt[],
  { w = 3, c = INK, closed = true, seed = 1, a = 1, gap = 0 }: InkStyle = {}
): void {
  let q = resample(p, closed, 3);
  if (q.length < 4) return;
  const random = rng(seed * 101);
  const f1 = 2 + random() * 2;
  const f2 = 5 + random() * 3;
  const p1 = random() * TAU;
  const p2 = random() * TAU;
  if (closed) {
    const start = Math.floor(random() * q.length);
    q = [...q.slice(start), ...q.slice(0, start)];
    const cut = Math.floor(q.length * gap);
    q = cut ? q.slice(cut) : [...q, ...q.slice(0, 3)];
  }
  // the line is a thin filled shape: one side forward, the other side back
  const n = q.length;
  const side = new Array<Pt>(n * 2);
  for (let i = 0; i < n; i++) {
    const before = q[Math.max(0, i - 1)];
    const after = q[Math.min(n - 1, i + 1)];
    const dx = after[0] - before[0];
    const dy = after[1] - before[1];
    const d = Math.hypot(dx, dy) || 1;
    const t = i / n;
    let half = w * (0.72 + 0.28 * Math.sin(t * TAU * f1 + p1) + 0.14 * Math.sin(t * TAU * f2 + p2));
    if (!closed || gap) half *= Math.min(1, 0.25 + Math.min(i, n - 1 - i) / 7);
    half = Math.max(w * 0.28, half) / 2;
    side[i] = [q[i][0] - (dy / d) * half, q[i][1] + (dx / d) * half];
    side[2 * n - 1 - i] = [q[i][0] + (dy / d) * half, q[i][1] - (dx / d) * half];
  }
  fill(g, side, c, a);
}

/** An open ink line through a few points. */
export function line(g: Ctx, points: Pt[], style: InkStyle = {}): void {
  ink(g, points.length > 2 ? curve(points) : points, { closed: false, ...style });
}

function bounds(p: Pt[]) {
  const xs = p.map((q) => q[0]);
  const ys = p.map((q) => q[1]);
  return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
}

export interface HatchStyle {
  /** Direction of the strokes, in radians. */
  ang?: number;
  gap?: number;
  w?: number;
  a?: number;
  seed?: number;
}

/** Pencil strokes inside a shape. */
export function hatch(
  g: Ctx,
  clip: Pt[],
  color: string,
  { ang = -0.9, gap = 7, w = 1.6, a = 0.35, seed = 3 }: HatchStyle = {}
): void {
  const { x0, x1, y0, y1 } = bounds(clip);
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const reach = Math.hypot(x1 - x0, y1 - y0) / 2;
  const random = rng(seed * 17);
  const co = Math.cos(ang);
  const si = Math.sin(ang);
  g.save();
  trace(g, clip);
  g.clip();
  g.strokeStyle = color;
  g.lineCap = 'round';
  for (let d = -reach; d < reach; d += gap * (0.7 + random() * 0.6)) {
    const bend = d + (random() - 0.5) * 5;
    const s0 = -reach * (0.75 + random() * 0.25);
    const s1 = reach * (0.75 + random() * 0.25);
    g.globalAlpha = a * (0.5 + random() * 0.5);
    g.lineWidth = w * (0.6 + random() * 0.7);
    g.beginPath();
    g.moveTo(cx + co * s0 - si * d, cy + si * s0 + co * d);
    g.quadraticCurveTo(cx - si * bend, cy + co * bend, cx + co * s1 - si * d, cy + si * s1 + co * d);
    g.stroke();
  }
  g.restore();
}

/** Crumbs, herbs, pepper: small blobs scattered inside a shape. */
export function specks(
  g: Ctx,
  clip: Pt[],
  colors: string[],
  count: number,
  rMin: number,
  rMax: number,
  seed = 5,
  alpha = 1
): void {
  const { x0, x1, y0, y1 } = bounds(clip);
  const random = rng(seed * 13);
  const between = (a: number, b: number) => a + random() * (b - a);
  g.save();
  trace(g, clip);
  g.clip();
  for (let i = 0; i < count; i++) {
    const x = between(x0, x1);
    const y = between(y0, y1);
    const rx = between(rMin, rMax);
    const ry = between(rMin, rMax) * 0.8;
    const dot = blob(x, y, rx, ry, 0.12, i + seed, random() * 3, 12);
    const color = colors[Math.floor(random() * colors.length)];
    fill(g, dot, color, alpha * (0.6 + random() * 0.4));
  }
  g.restore();
}

let noise: AnyCanvas | undefined;

function paperNoise(): AnyCanvas {
  if (noise) return noise;
  const { canvas, g } = makeCanvas(256, 256);
  const image = g.createImageData(256, 256);
  const random = rng(99);
  for (let i = 0; i < image.data.length; i += 4) {
    const v = random();
    const [red, green, blue] = v < 0.5 ? [80, 40, 30] : [255, 250, 235];
    image.data[i] = red;
    image.data[i + 1] = green;
    image.data[i + 2] = blue;
    image.data[i + 3] = Math.pow(Math.abs(v - 0.5) * 2, 3) * 58;
  }
  g.putImageData(image, 0, 0);
  return (noise = canvas);
}

/** Paper tooth, only where there is paint already. */
export function grain(g: Ctx, width: number, height: number, alpha = 0.5): void {
  const pattern = g.createPattern(paperNoise(), 'repeat');
  if (!pattern) return;
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'source-atop';
  g.globalAlpha = alpha;
  g.fillStyle = pattern;
  g.fillRect(0, 0, width, height);
  g.restore();
}

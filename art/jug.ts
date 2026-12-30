import { blob, curve, type Pt } from './shapes';
import { fill, hatch, ink, line, trace, type Ctx } from './brush';
export interface SyrupInk {
  deep: string;
  mid: string;
}

/** The syrup jug. `tilt` runs from 0 (standing) to 1 (pouring), `full` from 0 to 1. */
export function jug(g: Ctx, tilt: number, col: SyrupInk, full = 1) {
  const t = tilt;
  const B: Pt = [t * 44, t * 5];
  const R: Pt = [-t * 44 - 3, -t * 5 - 3];
  const rr = 50;
  const rx = rr * (1 - 0.5 * t);
  const rim = blob(R[0], R[1], rx, rr, 0.01, 3);
  const bot = blob(B[0], B[1], 60, 60, 0.012, 2);
  const cream = '#fffaf0';
  const red = '#c8372d';
  const hx = B[0] + 56 - t * 26; // handle
  const H = curve(
    [
      [hx - 10, -11],
      [hx + 34, -12],
      [hx + 42, 0],
      [hx + 34, 12],
      [hx - 10, 11],
      [hx - 10, -11]
    ],
    6
  );
  if (t < 0.5) {
    fill(g, H, red);
    ink(g, H, { w: 3, seed: 4 });
  }
  const hull: Pt[] = [];
  for (let i = 0; i <= 24; i++) {
    const a = -Math.PI / 2 + (i / 24) * Math.PI;
    hull.push([B[0] + Math.cos(a) * 60, B[1] + Math.sin(a) * 60]);
  }
  for (let i = 0; i <= 24; i++) {
    const a = Math.PI / 2 + (i / 24) * Math.PI;
    hull.push([R[0] + Math.cos(a) * rx, R[1] + Math.sin(a) * rr]);
  }
  const body = t > 0.05 ? hull : bot;
  fill(g, body, cream);
  g.save();
  trace(g, body);
  g.clip();
  fill(g, blob(B[0] + 20, B[1] + 26, 58, 48, 0.03, 4), '#6d86a8', 0.32);
  hatch(g, body, '#6d86a8', { a: 0.25, gap: 8, seed: 5 });
  if (t > 0.05) {
    for (const k of [0.35, 0.62]) {
      const cx = R[0] + (B[0] - R[0]) * k + 12;
      const q = t * 16;
      line(
        g,
        [
          [cx + q, -58],
          [cx, -40],
          [cx - q * 0.6, 0],
          [cx, 40],
          [cx + q, 58]
        ],
        { w: 5.5, c: red, a: 0.9, seed: 5 }
      );
    }
  }
  g.restore();
  ink(g, body, { w: 3.6, seed: 2 });
  if (t >= 0.5) {
    fill(g, H, red);
    ink(g, H, { w: 3, seed: 4 });
  }
  const nose: Pt[] = [
    [R[0] - rx * 0.82, R[1] - 19],
    [R[0] - rx - 24, R[1]],
    [R[0] - rx * 0.82, R[1] + 19]
  ];
  const lip = curve([nose[0], [R[0] - rx - 14, R[1] - 8], nose[1], [R[0] - rx - 14, R[1] + 8], nose[2]], 6);
  fill(g, rim, red);
  fill(g, lip, red);
  ink(g, lip, { w: 3.2, closed: false, seed: 3 });
  ink(g, rim, { w: 3.2, seed: 6, a: 0.9 });
  fill(
    g,
    lip.map(([x, y]) => [x + 5, R[1] + (y - R[1]) * 0.6]),
    col.deep
  );
  const inn = blob(R[0], R[1], rx * 0.8, rr * 0.82, 0.01, 7);
  fill(g, inn, '#c3cad6');
  fill(g, blob(R[0] + 6, R[1] + 8, rx * 0.66, rr * 0.66, 0.02, 7), '#e4e9ee');
  g.save();
  trace(g, inn);
  g.clip();
  if (full > 0.02) {
    const m = 0.42 + 0.58 * full;
    const ox = -(1 - m) * rx * 0.7 * t;
    fill(g, blob(R[0] - 3 - t * 6 + ox, R[1] + 4, rx * 0.8 * m, rr * 0.78 * m, 0.03, 8), col.deep);
    fill(g, blob(R[0] - 6 + ox, R[1] + 8 * m, rx * 0.58 * m, rr * 0.45 * m, 0.06, 9), col.mid, 0.8);
    fill(
      g,
      blob(R[0] - rx * 0.3 * m + ox, R[1] - 14 * m, rx * 0.24 * m, 5 * m, 0.1, 5, -0.4),
      '#fff1c4',
      0.95
    );
  }
  g.restore();
  ink(g, inn, { w: 2.2, seed: 8 });
}

/** Where the syrup leaves the spout, measured from the middle of the jug. */
export function spout(tilt: number): Pt {
  return [-tilt * 44 - 3 - 50 * (1 - 0.5 * tilt) - 22, -tilt * 5 - 3];
}

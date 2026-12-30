import { TAU } from './random';
import { blob, curve, pts } from './shapes';
import { fill, hatch, ink, line, type Ctx } from './brush';

/** Fruit and nuts, each drawn around its own middle. */

export function blueberry(g: Ctx, x: number, y: number, s = 1, seed = 1) {
  g.save();
  g.translate(x, y);
  g.rotate(seed);
  g.scale(s, s);
  const b = blob(0, 0, 17, 17, 0.02, seed, 0, 30);
  fill(g, blob(5, 6, 17, 17, 0.02, seed, 0, 30), '#3b1420', 0.35);
  fill(g, b, '#43518f');
  fill(g, blob(3, 4, 13, 13, 0.04, seed, 0, 24), '#2c3270', 0.8);
  fill(g, blob(-5, -6, 7, 5, 0.1, seed, 0.6, 18), '#93a7dc', 0.8);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU;
    fill(
      g,
      [
        [Math.cos(a - 0.5) * 3.4, Math.sin(a - 0.5) * 3.4],
        [Math.cos(a) * 8, Math.sin(a) * 8],
        [Math.cos(a + 0.5) * 3.4, Math.sin(a + 0.5) * 3.4]
      ],
      '#1d1d4a'
    );
  }
  ink(g, b, { w: 2.4, seed });
  g.restore();
}

export function raspberry(g: Ctx, x: number, y: number, s = 1, seed = 1) {
  g.save();
  g.translate(x, y);
  g.rotate(seed * 1.7);
  g.scale(s, s);
  const o = blob(0, 0, 21, 19, 0.03, seed, 0, 30);
  fill(g, blob(5, 6, 21, 19, 0.03, seed, 0, 30), '#3b1420', 0.35);
  fill(g, o, '#b3203c');
  for (const [n, R] of pts([10, 14.5, 5, 6.5])) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + R;
      const px = Math.cos(a) * R;
      const py = Math.sin(a) * R * 0.92;
      const d = blob(px, py, 5.6, 5.6, 0.04, i + seed, 0, 16);
      fill(g, d, '#dc3d55');
      fill(g, blob(px - 1.6, py - 1.8, 1.8, 1.5, 0.1, i, 0, 8), '#ffc2c4');
      ink(g, d, { w: 1.3, a: 0.7, seed: i + 1 });
    }
  }
  fill(g, blob(0, 0, 2.6, 2.6, 0.1, 2, 0, 10), '#6d0f24');
  g.restore();
}

export function banana(g: Ctx, x: number, y: number, s = 1, seed = 1) {
  g.save();
  g.translate(x, y);
  g.rotate(seed * 2.1);
  g.scale(s, s);
  const o = blob(0, 0, 27, 25, 0.025, seed, 0, 36);
  fill(g, blob(5, 7, 27, 25, 0.025, seed, 0, 36), '#5b2c1c', 0.32);
  fill(g, o, '#f3cf63');
  fill(g, blob(0, 0, 23.5, 21.5, 0.03, seed + 1, 0, 36), '#fff3c0');
  fill(g, blob(1, 1, 12, 10, 0.1, seed + 2, 0, 24), '#f6dc8c');
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    fill(g, blob(Math.cos(a) * 6, Math.sin(a) * 5, 2, 1.1, 0.1, i, a, 8), '#6b3a1d');
  }
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU + 0.3;
    line(
      g,
      [
        [Math.cos(a) * 14, Math.sin(a) * 13],
        [Math.cos(a) * 19, Math.sin(a) * 17.5]
      ],
      { w: 1.3, c: '#d2a040', seed: i + 1 }
    );
  }
  ink(g, o, { w: 2.5, seed });
  g.restore();
}

export function walnut(g: Ctx, x: number, y: number, s = 1, seed = 1) {
  g.save();
  g.translate(x, y);
  g.rotate(seed * 1.3);
  g.scale(s, s);
  const p = curve(
    pts([
      -19, 0, -15, -12, -5, -13, 0, -8, 6, -14, 16, -10, 19, 1, 14, 12, 5, 12, 0, 7, -6, 13, -15, 10, -19, 0
    ]),
    6
  );
  g.save();
  g.translate(4, 6);
  fill(g, p, '#4a2217', 0.35);
  g.restore();
  fill(g, p, '#b97b3f');
  hatch(g, p, '#6e3b18', { a: 0.45, gap: 5, seed });
  for (const q of [
    pts([-13, -4, -8, -8, -6, -2, -11, 4]),
    pts([4, -6, 10, -8, 12, -2, 7, 3]),
    pts([-7, 5, -3, 8]),
    pts([4, 7, 10, 6, 13, 3]),
    pts([0, -7, 1, 0, 0, 7])
  ]) {
    line(g, q, { w: 2, seed, a: 0.85 });
  }
  ink(g, p, { w: 2.5, seed });
  g.restore();
}

export function hazelnut(g: Ctx, x: number, y: number, s = 1, seed = 1) {
  g.save();
  g.translate(x, y);
  g.rotate(seed * 2);
  g.scale(s, s);
  const p = curve(pts([0, -17, 12, -9, 15, 3, 8, 14, -8, 14, -15, 3, -12, -9, 0, -17]), 6);
  g.save();
  g.translate(4, 6);
  fill(g, p, '#200b06', 0.4);
  g.restore();
  fill(g, p, '#d99a55');
  fill(g, blob(-4, -3, 6, 8, 0.1, seed, 0.4, 18), '#f3c98c', 0.8);
  fill(g, blob(0, 11, 11, 5.4, 0.06, seed, 0, 20), '#f7dfb4');
  line(g, pts([-10, 8, 0, 6, 10, 8]), { w: 1.6, seed });
  ink(g, p, { w: 2.4, seed });
  g.restore();
}

export function tomato(g: Ctx, x: number, y: number, rot: number, s = 1) {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.scale(s, s);
  const p = blob(0, 0, 23, 21, 0.02, 5, 0, 36);
  fill(g, blob(5, 6, 23, 21, 0.02, 5, 0, 36), '#3b1420', 0.3);
  fill(g, p, '#d63a2a');
  for (const k of [0, 1, 2]) {
    const a = (k / 3) * TAU;
    fill(g, blob(Math.cos(a) * 10, Math.sin(a) * 9, 7, 5.2, 0.06, k + 1, a + 1.57, 20), '#ff8a5c');
    for (const d of [-2.4, 2.4]) {
      fill(
        g,
        blob(Math.cos(a) * 10 - Math.sin(a) * d, Math.sin(a) * 9 + Math.cos(a) * d, 1.6, 1.1, 0.1, 2, 0, 8),
        '#fff0b8'
      );
    }
  }
  ink(g, p, { w: 2.4, seed: 3 });
  g.restore();
}

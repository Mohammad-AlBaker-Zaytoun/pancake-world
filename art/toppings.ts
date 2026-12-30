import { blob, box, curve, pts } from './shapes';
import { fill, hatch, ink, line, trace, type Ctx } from './brush';

/** Everything else that goes on top. */

export * from './fruit';

export function butter(g: Ctx, x: number, y: number, s = 1, rot = 0.3) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  fill(g, blob(4, 7, 47, 39, 0.09, 4), '#ffd45a', 0.75);
  fill(g, blob(1, 3, 38, 31, 0.08, 9), '#ffe694', 0.8);
  g.rotate(rot);
  const side = box(5, 7, 50, 45, 8, 1, 2);
  const top = box(0, 0, 49, 43, 8, 1, 2);
  fill(g, side, '#e5a92f');
  ink(g, side, { w: 2.6, seed: 2 });
  fill(g, top, '#ffe684');
  fill(g, box(-5, -5, 32, 26, 7, 1, 3), '#fff6c4', 0.9);
  hatch(g, top, '#d99a22', { a: 0.3, gap: 7, seed: 8 });
  ink(g, top, { w: 2.4, seed: 5 });
  g.restore();
}

export function shard(g: Ctx, x: number, y: number, rot: number, s = 1, seed = 1) {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.scale(s, s);
  const p = pts([-24, -7, -4, -10, 23, -5, 18, 6, -8, 9, -22, 5]);
  g.save();
  g.translate(4, 6);
  fill(g, p, '#200b06', 0.4);
  g.restore();
  fill(g, p, '#3b170e');
  fill(g, pts([-20, -5, -4, -8, 20, -4, -6, -2]), '#8a5033', 0.8);
  ink(g, p, { w: 2.2, seed, c: '#1f0b06' });
  g.restore();
}

export function cream(g: Ctx, x: number, y: number, s = 1, seed = 1) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  const p = blob(0, 0, 44, 40, 0.09, seed);
  fill(g, blob(6, 8, 44, 40, 0.09, seed), '#4a2217', 0.28);
  fill(g, p, '#fffdf5');
  g.save();
  trace(g, p);
  g.clip();
  fill(g, blob(14, 15, 36, 28, 0.12, seed + 2), '#b7c5e2', 0.5);
  g.restore();
  fill(g, blob(-3, -4, 27, 23, 0.1, seed + 3), '#fffef9');
  line(g, pts([-20, 6, -8, 17, 12, 13, 18, -3, 6, -14, -8, -8, -3, 3, 6, 0]), {
    w: 2.2,
    c: '#8b9cc0',
    seed
  });
  ink(g, p, { w: 2.7, seed });
  g.restore();
}

export function leaf(g: Ctx, x: number, y: number, rot: number, s = 1, c = '#5e9a45', seed = 1) {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.scale(s, s);
  const p = curve(pts([-24, 0, -10, -11, 8, -10, 25, 0, 8, 10, -10, 11, -24, 0]), 6);
  g.save();
  g.translate(4, 6);
  fill(g, p, '#3b1420', 0.3);
  g.restore();
  fill(g, p, c);
  fill(g, curve(pts([-22, 0, -8, -9, 8, -8, 24, 0]), 6), '#a4cc74', 0.7);
  line(g, pts([-28, 0, 0, 1, 20, 0]), { w: 1.8, c: '#2c5626', seed });
  for (const k of [-10, 0, 9]) {
    line(
      g,
      [
        [k, 0],
        [k + 6, -6]
      ],
      { w: 1.2, c: '#2c5626', seed: 2 }
    );
    line(
      g,
      [
        [k, 0],
        [k + 6, 6]
      ],
      { w: 1.2, c: '#2c5626', seed: 3 }
    );
  }
  ink(g, p, { w: 2.2, seed });
  g.restore();
}

export function petal(g: Ctx, x: number, y: number, rot: number, seed = 1) {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  const p = curve(pts([-12, 0, -4, -9, 9, -8, 13, 0, 8, 8, -4, 8, -12, 0]), 5);
  fill(g, p, '#ef8fa0');
  fill(g, blob(4, -2, 6, 4, 0.1, seed, 0, 14), '#ffd0d3', 0.9);
  ink(g, p, { w: 1.9, seed });
  g.restore();
}

export function egg(g: Ctx, x: number, y: number, s = 1, seed = 1) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  const w = blob(0, 0, 80, 72, 0.075, seed);
  fill(g, blob(6, 8, 80, 72, 0.075, seed), '#4a2217', 0.3);
  fill(g, w, '#d99242');
  fill(g, blob(-1, -1, 76, 68, 0.08, seed), '#fffaf0');
  fill(g, blob(-8, -8, 56, 48, 0.08, seed + 3), '#ffffff');
  hatch(g, w, '#b8c5dc', { a: 0.32, gap: 8, seed });
  for (const [a, b, r] of [
    [-52, 22, 6],
    [38, 44, 5],
    [56, -14, 4],
    [-30, -46, 5]
  ]) {
    ink(g, blob(a, b, r, r, 0.1, a + 90, 0, 14), { w: 1.4, a: 0.5 });
  }
  ink(g, w, { w: 2.8, seed });
  const yk = blob(6, 2, 30, 29, 0.025, 4);
  fill(g, blob(9, 7, 31, 30, 0.025, 4), '#d9a34a', 0.5);
  fill(g, yk, '#fbb01f');
  g.save();
  trace(g, yk);
  g.clip();
  fill(g, blob(14, 12, 26, 24, 0.05, 5), '#ee8a12', 0.75);
  g.restore();
  fill(g, blob(-4, -9, 9, 6, 0.1, 3, -0.6), '#fff4cc');
  ink(g, yk, { w: 2.5, seed: 6 });
  g.restore();
}

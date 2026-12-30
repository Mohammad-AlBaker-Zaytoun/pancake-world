import { TAU, rng } from './random';
import { blob, box, curve, pts } from './shapes';
import { cast, fill, hatch, ink, line, specks, trace, type Ctx } from './brush';
import { leaf } from './toppings';

/** The other things on the table. */

export function napkin(g: Ctx, x: number, y: number, rot: number, s = 1) {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.scale(s, s);
  const p = box(0, 0, 330, 330, 10, 3, 7);
  cast(g, p, 8, 11, 0.26);
  fill(g, p, '#ffd777');
  g.save();
  trace(g, p);
  g.clip();
  for (let k = -3; k < 4; k++) {
    line(
      g,
      [
        [k * 52, -170],
        [k * 52 + 3, 170]
      ],
      { w: 9, c: '#ef9d2f', a: 0.5, seed: k + 9 }
    );
    line(
      g,
      [
        [-170, k * 52],
        [170, k * 52 + 3]
      ],
      { w: 9, c: '#ef9d2f', a: 0.5, seed: k + 19 }
    );
  }
  g.restore();
  line(g, pts([-160, -40, 0, -30, 160, -52]), { w: 3, a: 0.3 });
  ink(g, p, { w: 3.2, seed: 4 });
  g.restore();
}

export function fork(g: Ctx, x: number, y: number, rot: number, s = 1) {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.scale(s, s);
  const h = curve(
    pts([
      -7, 150, -6, 40, -5, -40, -20, -70, -21, -140, -14, -140, -12, -86, -5, -86, -4, -142, 4, -142, 5, -86,
      12, -86, 14, -140, 21, -140, 20, -70, 5, -40, 6, 40, 8, 150, 0, 158, -7, 150
    ]),
    5
  );
  cast(g, h, 9, 12);
  fill(g, h, '#e3ecef');
  hatch(g, h, '#6b87a5', { a: 0.5, gap: 8, seed: 3 });
  fill(g, box(0, 100, 18, 104, 8, 0.6, 2), '#c8372d');
  ink(g, box(0, 100, 18, 104, 8, 0.6, 2), { w: 2.4 });
  ink(g, h, { w: 2.8, seed: 3 });
  g.restore();
}

export function knife(g: Ctx, x: number, y: number, rot: number, s = 1) {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.scale(s, s);
  const h = curve(pts([-8, 50, -9, -110, -2, -148, 10, -120, 13, -20, 8, 50, -8, 50]), 6);
  cast(g, h, 9, 12);
  fill(g, h, '#edf4f5');
  hatch(g, h, '#6b87a5', { a: 0.45, gap: 9, seed: 6 });
  ink(g, h, { w: 2.8, seed: 5 });
  const k = box(0, 102, 20, 110, 9, 0.6, 3);
  fill(g, k, '#c8372d');
  ink(g, k, { w: 2.6 });
  g.restore();
}

export function coffee(g: Ctx, x: number, y: number, s = 1) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  const sa = blob(0, 0, 104, 104, 0.01, 4);
  cast(g, sa);
  fill(g, sa, '#ffd9d2');
  ink(g, blob(0, 0, 94, 94, 0.01, 5), { w: 6, c: '#c9574f' });
  ink(g, sa, { w: 3.4 });
  const c = blob(-4, -5, 64, 64, 0.01, 6);
  fill(g, blob(8, 11, 64, 64, 0.01, 6), '#8d3e47', 0.4);
  line(g, pts([44, 30, 76, 52, 90, 42, 76, 26, 54, 14]), { w: 17 });
  line(g, pts([44, 30, 76, 52, 90, 42, 76, 26, 54, 14]), { w: 10, c: '#fffaf0' });
  fill(g, c, '#fffaf0');
  ink(g, c, { w: 3.4 });
  const k = blob(-4, -4, 52, 52, 0.012, 7);
  fill(g, k, '#6b3420');
  g.save();
  trace(g, k);
  g.clip();
  fill(g, blob(4, 5, 48, 47, 0.02, 8), '#9a5a34');
  g.restore();
  for (let i = 0; i < 4; i++) {
    fill(g, blob(-4, -22 + i * 11, 30 - i * 6, 7, 0.08, i + 3), '#f7dfb4', 0.95);
  }
  line(g, pts([-4, -34, -3, 22]), { w: 3, c: '#9a5a34' });
  ink(g, k, { w: 2.4 });
  g.restore();
}

export function juice(g: Ctx, x: number, y: number, s = 1) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  const o = blob(0, 0, 60, 60, 0.01, 4);
  cast(g, o, 20, 27, 0.26);
  fill(g, blob(26, 34, 40, 34, 0.05, 5), '#ffc04a', 0.5);
  fill(g, o, '#e8f5f6');
  const j = blob(0, 1, 50, 50, 0.012, 5);
  fill(g, j, '#f9a51f');
  fill(g, blob(5, 7, 40, 38, 0.04, 6), '#ffc24a');
  const sl = blob(16, -14, 30, 30, 0.02, 6, 0, 40);
  fill(g, sl, '#ff9326');
  fill(g, blob(16, -14, 25, 25, 0.02, 6, 0, 40), '#ffd98a');
  for (let i = 0; i < 8; i++) {
    g.save();
    g.translate(16, -14);
    g.rotate((i / 8) * TAU);
    fill(g, pts([4, 0, 21, -6.5, 22, 6.5]), '#ffa63c');
    g.restore();
  }
  ink(g, sl, { w: 2.2 });
  ink(g, j, { w: 2.2, a: 0.8 });
  ink(g, o, { w: 3.2 });
  g.save();
  g.strokeStyle = '#fff';
  g.lineWidth = 6;
  g.lineCap = 'round';
  g.beginPath();
  g.arc(0, 0, 44, 2.7, 3.6);
  g.stroke();
  g.restore();
  g.restore();
}

export function flowers(g: Ctx, x: number, y: number, s = 1) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  cast(g, blob(6, 6, 100, 88, 0.09, 4), 22, 30, 0.26);
  const o = blob(0, 0, 46, 46, 0.01, 3);
  fill(g, o, '#2f6fae');
  ink(g, o, { w: 3 });
  const r = rng(8);
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * TAU + r() * 0.3;
    leaf(g, Math.cos(a) * 72, Math.sin(a) * 66, a, 1.5, i % 2 ? '#5e9a45' : '#3f7d43', i + 1);
  }
  const heads: [x: number, y: number, size: number, color: string][] = [
    [-34, -26, 1, '#ffffff'],
    [34, -34, 0.85, '#ffd23f'],
    [6, 30, 1.05, '#ffffff'],
    [52, 24, 0.8, '#ef8fa0'],
    [-50, 30, 0.8, '#ef8fa0'],
    [0, -62, 0.7, '#ffffff']
  ];
  for (const [a, b, z, c] of heads) {
    g.save();
    g.translate(a, b);
    g.scale(z, z);
    for (let i = 0; i < 9; i++) {
      g.save();
      g.rotate((i / 9) * TAU);
      const p = blob(21, 0, 14, 7.6, 0.05, i + 2, 0, 20);
      fill(g, p, c);
      ink(g, p, { w: 1.7, a: 0.8, seed: i + 1 });
      g.restore();
    }
    const m = blob(0, 0, 11, 11, 0.04, 4, 0, 20);
    fill(g, m, '#f0a51e');
    specks(g, m, ['#a85f12'], 9, 1, 2, 5);
    ink(g, m, { w: 2 });
    g.restore();
  }
  g.restore();
}

export function butterdish(g: Ctx, x: number, y: number, rot: number, s = 1) {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.scale(s, s);
  const o = box(0, 0, 210, 130, 34, 1, 5);
  cast(g, o);
  fill(g, o, '#cfe3c0');
  ink(g, box(0, 0, 192, 112, 28, 1, 5), { w: 3.5, c: '#4f8a4c' });
  ink(g, o, { w: 3.4 });
  const sd = box(-10, 8, 122, 68, 9, 1, 4);
  const tp = box(-15, 0, 122, 64, 9, 1, 4);
  fill(g, sd, '#e5a92f');
  ink(g, sd, { w: 2.6 });
  fill(g, tp, '#ffe684');
  hatch(g, tp, '#d99a22', { a: 0.3, gap: 9 });
  ink(g, tp, { w: 2.6 });
  const sl = box(66, 4, 16, 62, 6, 1, 3, 0.16);
  fill(g, sl, '#fff0ab');
  ink(g, sl, { w: 2.4 });
  g.restore();
}

export function card(g: Ctx, x: number, y: number, rot: number, w: number, h: number) {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  const o = box(0, 0, w, h, 4, 1.4, 6);
  cast(g, o, 8, 11);
  fill(g, o, '#fffdf4');
  ink(g, o, { w: 2.8, seed: 5 });
  const st = box(w / 2 - 38, -h / 2 + 42, 46, 54, 2, 0.6, 3);
  fill(g, st, '#ffd777');
  fill(g, blob(w / 2 - 38, -h / 2 + 42, 15, 15, 0.03, 4), '#d98f3b');
  ink(g, blob(w / 2 - 38, -h / 2 + 42, 15, 15, 0.03, 4), { w: 2 });
  ink(g, st, { w: 1.8 });
  for (const k of [0, 1, 2]) {
    line(
      g,
      [
        [w / 2 - 96, -h / 2 + 30 + k * 11],
        [w / 2 - 84, -h / 2 + 26 + k * 11],
        [w / 2 - 72, -h / 2 + 32 + k * 11],
        [w / 2 - 56, -h / 2 + 28 + k * 11]
      ],
      { w: 2, c: '#2f6fae', a: 0.7, seed: k + 1 }
    );
  }
  g.restore();
}

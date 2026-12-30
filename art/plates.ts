import { TAU, rng } from './random';
import { blob, pts } from './shapes';
import { fill, ink, line, specks, trace, type Ctx } from './brush';

/** Plates, seen from above. The rim has radius 200 and the origin is the middle. */

/** Ground colour and pattern colour. */
const PLATES = {
  blue: ['#fffaf0', '#2f6fae'],
  red: ['#fff6ea', '#c8372d'],
  green: ['#cfe3c0', '#4f8a4c'],
  mustard: ['#ffe39a', '#d58a1c'],
  white: ['#fffdf7', '#7c9fb8'],
  pink: ['#ffd9d2', '#c9574f']
} as const;

export type PlateStyle = keyof typeof PLATES;

export function plate(g: Ctx, style: PlateStyle, seed: number) {
  const S = PLATES[style];
  const rim = blob(0, 0, 200, 200, 0.006, seed);
  const well = blob(3, 4, 146, 146, 0.008, seed + 3);
  fill(g, rim, S[0]);
  fill(g, blob(5, 7, 152, 152, 0.008, seed + 5), '#6d86a8', 0.26);
  fill(g, well, S[0]);
  fill(g, blob(14, 16, 128, 128, 0.02, seed + 4), '#ffffff', 0.45);
  g.save();
  trace(g, rim);
  g.clip(); // light side and shade side of the rim
  g.globalAlpha = 0.2;
  g.fillStyle = '#4b6794';
  g.beginPath();
  g.rect(-220, -220, 440, 440);
  g.arc(-9, -12, 194, 0, TAU, true);
  g.fill();
  g.globalAlpha = 0.85;
  g.lineWidth = 9;
  g.strokeStyle = '#fff';
  g.beginPath();
  g.arc(4, 5, 184, 3.5, 4.5);
  g.stroke();
  g.restore();
  const r = rng(seed + 50);
  const C = S[1];
  if (style === 'blue' || style === 'white') {
    ink(g, blob(0, 0, 189, 189, 0.005, seed + 7), { w: 7, c: C, seed, a: 0.9 });
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * TAU + r() * 0.05;
      g.save();
      g.rotate(a);
      if (style === 'blue') line(g, pts([162, -7, 170, 0, 162, 8]), { w: 5, c: C, seed: i + 1, a: 0.9 });
      else fill(g, blob(169, 0, 5, 5, 0.1, i + 1, 0, 14), C, 0.9);
      g.restore();
    }
  }
  if (style === 'red') {
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * TAU;
      g.save();
      g.rotate(a);
      fill(g, blob(190, 0, 15, 25, 0.05, i + 2, 0, 24), C, 0.92);
      g.restore();
    }
    fill(g, blob(0, 0, 178, 178, 0.006, seed + 2), S[0]);
    fill(g, blob(5, 7, 152, 152, 0.008, seed + 5), '#6d86a8', 0.26);
    fill(g, well, S[0]);
    ink(g, blob(0, 0, 166, 166, 0.006, seed + 8), { w: 3, c: C, seed: seed + 4 });
  }
  if (style === 'green') {
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU + 0.1;
      g.save();
      g.rotate(a);
      g.translate(172, 0);
      g.rotate(1.2);
      fill(g, blob(0, 0, 18, 7, 0.06, i + 3, 0, 24), C, 0.9);
      line(g, pts([-22, 0, 16, 0]), { w: 2, c: '#cfe3c0', seed: i + 1 });
      g.restore();
    }
  }
  if (style === 'mustard') {
    ink(g, blob(0, 0, 191, 191, 0.005, seed + 7), { w: 9, c: C, seed });
    specks(g, rim, ['#a85f12'], 70, 1, 2.6, seed, 0.7);
    fill(g, well, '#ffeebc');
  }
  if (style === 'pink') {
    for (let i = 0; i < 40; i++) {
      g.save();
      g.rotate((i / 40) * TAU);
      line(g, pts([158, 0, 186, 1]), { w: 6, c: C, seed: i + 1, a: 0.85 });
      g.restore();
    }
  }
  ink(g, well, { w: 1.7, seed: seed + 2, a: 0.5, gap: 0.3 });
  ink(g, rim, { w: 4, seed });
}

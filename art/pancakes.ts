import { TAU, rng } from './random';
import { blob, curve, type Pt } from './shapes';
import { fill, hatch, ink, specks, trace, type Ctx } from './brush';

/** The dough itself: round cakes and folded atayef. */

const DOUGH = {
  gold: {
    side: '#f4d597',
    side2: '#e0ae62',
    ring: '#eab45e',
    top: '#d98f3b',
    brown: '#b9652184',
    deep: '#9a4a1a',
    pit: '#f0c47a'
  },
  cocoa: {
    side: '#a8704a',
    side2: '#7f4a2e',
    ring: '#87492c',
    top: '#6d3621',
    brown: '#4d211684',
    deep: '#3a160e',
    pit: '#96583a'
  }
};

export type Dough = keyof typeof DOUGH;

export function cake(g: Ctx, x: number, y: number, r: number, seed: number, kind: Dough = 'gold') {
  const D = DOUGH[kind];
  const out = blob(x, y, r, r * 0.985, 0.016, seed);
  fill(g, blob(x + 9, y + 11, r * 1.01, r, 0.016, seed), '#5b2c1c', 0.33); // its shadow
  fill(g, out, D.side);
  g.save();
  trace(g, out);
  g.clip();
  fill(g, blob(x - r * 0.05, y - r * 0.06, r * 0.985, r * 0.975, 0.016, seed), D.side2, 0.55);
  const face = blob(x - r * 0.015, y - r * 0.02, r * 0.915, r * 0.9, 0.02, seed + 1);
  fill(g, face, D.ring);
  fill(g, blob(x, y, r * 0.85, r * 0.835, 0.028, seed + 2), D.top);
  const q = rng(seed * 77); // browning: layered washes that never sit quite on top of each other
  for (let i = 0; i < 5; i++) {
    fill(
      g,
      blob(
        x + (q() - 0.5) * r * 0.16,
        y + (q() - 0.5) * r * 0.16,
        r * (0.79 - i * 0.1),
        r * (0.77 - i * 0.1),
        0.06,
        seed + 10 + i
      ),
      D.brown.slice(0, 7),
      0.2
    );
  }
  ink(g, blob(x, y, r * 0.81, r * 0.8, 0.03, seed + 6), {
    w: r * 0.05,
    c: D.deep,
    a: 0.28,
    seed: seed + 3
  });
  for (let i = 0; i < 26; i++) {
    const a = q() * TAU;
    const d = Math.sqrt(q()) * r * 0.78;
    fill(
      g,
      blob(
        x + Math.cos(a) * d,
        y + Math.sin(a) * d,
        r * (0.02 + q() * 0.06),
        r * (0.015 + q() * 0.04),
        0.16,
        seed + i,
        q() * 3,
        18
      ),
      i % 3 ? D.deep : D.pit,
      i % 3 ? 0.2 : 0.5
    );
  }
  hatch(g, face, D.deep, { a: 0.2, gap: r * 0.075, w: r * 0.018, seed, ang: -0.75 });
  g.globalAlpha = 0.55;
  g.strokeStyle = D.pit;
  g.lineCap = 'round';
  g.lineWidth = r * 0.05;
  g.beginPath();
  g.arc(x, y, r * 0.8, 3.5, 4.6);
  g.stroke();
  g.lineWidth = r * 0.03;
  g.beginPath();
  g.arc(x, y, r * 0.7, 3.7, 4.25);
  g.stroke();
  g.restore();
  ink(g, face, { w: 1.5, a: 0.45, seed: seed + 9, gap: 0.35 });
  ink(g, out, { w: 3.4, seed });
}

/** A half-moon; its open edge is filled later by `ashta`. */
export function atayef(g: Ctx, x: number, y: number, r: number, rot: number, seed: number) {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  const D = DOUGH.gold;
  const half = curve(
    [
      [-r, 8],
      [-r * 0.93, -r * 0.45],
      [-r * 0.5, -r * 0.86],
      [0, -r * 0.98],
      [r * 0.5, -r * 0.86],
      [r * 0.93, -r * 0.45],
      [r, 8]
    ],
    8
  );
  const shape = [
    ...half,
    ...curve(
      [
        [r, 8],
        [r * 0.4, 20],
        [0, 16],
        [-r * 0.4, 20],
        [-r, 8]
      ],
      6
    )
  ];
  g.save();
  g.translate(6, 9);
  fill(g, shape, '#5b2c1c', 0.3);
  g.restore();
  fill(g, shape, D.side);
  g.save();
  trace(g, shape);
  g.clip();
  fill(g, blob(0, -r * 0.3, r * 0.9, r * 0.62, 0.03, seed), D.ring);
  fill(g, blob(0, -r * 0.32, r * 0.78, r * 0.5, 0.05, seed + 1), D.top, 0.9);
  fill(g, blob(-r * 0.1, -r * 0.36, r * 0.5, r * 0.3, 0.08, seed + 2), D.deep, 0.22);
  hatch(g, shape, D.deep, { a: 0.22, gap: 6, w: 1.5, seed, ang: 0.3 });
  g.restore();
  ink(g, shape, { w: 3.2, seed });
  g.restore();
}

/** The cream filling lies on top of the syrup. */
export function ashta(g: Ctx, x: number, y: number, r: number, rot: number, seed: number, extra: boolean) {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  const cream: Pt[] = [];
  for (let i = 0; i <= 8; i++) cream.push([-r * 0.86 + i * r * 0.215, 4 + (i % 2 ? -9 : -3)]);
  for (let i = 8; i >= 0; i--) cream.push([-r * 0.86 + i * r * 0.215, 20 + (i % 2 ? 13 : 4)]);
  const cr = curve([...cream, cream[0]], 6);
  fill(g, cr, '#fffdf4');
  hatch(g, cr, '#b9c6dd', { a: 0.5, gap: 6, w: 1.6, seed, ang: 1.1 });
  ink(g, cr, { w: 2.4, seed: seed + 3 });
  specks(g, cr, ['#6f9a3a', '#4f7a2a', '#a3bf57'], extra ? 80 : 42, 2, 4.6, seed + 4);
  g.restore();
}

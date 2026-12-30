import { rng } from './random';
import { type Pt } from './shapes';
import { fill, line, trace, type Ctx } from './brush';

/** The checked cloth: woven bands, a few creases. */

export function cloth(g: Ctx, w: number, h: number) {
  g.fillStyle = '#a5d0e4';
  g.fillRect(0, 0, w, h);
  const r = rng(12);
  const S = 132;
  const band = (v: number, vert: boolean) => {
    const L = vert ? h : w;
    const a: Pt[] = [];
    const b: Pt[] = [];
    for (let t = -10; t <= L + 40; t += 40) {
      a.push([t, v + (r() - 0.5) * 4]);
      b.unshift([t, v + S / 2 + (r() - 0.5) * 4]);
    }
    const q = [...a, ...b].map(([t, u]): Pt => (vert ? [u, t] : [t, u]));
    fill(g, q, '#5fa3cb', 0.36);
    g.save();
    trace(g, q);
    g.clip();
    g.strokeStyle = '#fff';
    for (let i = 0; i < 7; i++) {
      g.globalAlpha = 0.06 + r() * 0.1;
      g.lineWidth = 1 + r() * 4;
      const u = v + (r() * S) / 2;
      g.beginPath();
      if (vert) {
        g.moveTo(u, r() * h * 0.5);
        g.lineTo(u + r() * 4, h * (0.5 + r() * 0.5));
      } else {
        g.moveTo(r() * w * 0.5, u);
        g.lineTo(w * (0.5 + r() * 0.5), u + r() * 4);
      }
      g.stroke();
    }
    g.restore();
  };
  for (let y = 20; y < h; y += S) band(y, false);
  for (let x = 34; x < w; x += S) band(x, true);
  for (let i = 0; i < 9; i++) {
    const x = r() * w;
    const y = r() * h;
    const d = 90 + r() * 120;
    line(
      g,
      [
        [x, y],
        [x + d * 0.5, y + 14 + r() * 20],
        [x + d, y + r() * 60]
      ],
      { w: 7, c: '#3d82b1', a: 0.16, seed: i + 1 }
    );
    line(
      g,
      [
        [x - 4, y - 8],
        [x + d * 0.5 - 3, y + 6 + r() * 20],
        [x + d, y - 9 + r() * 60]
      ],
      { w: 5, c: '#fff', a: 0.3, seed: i + 2 }
    );
  }
}

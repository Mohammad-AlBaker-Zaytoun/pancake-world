import { rng } from './random';
import { blob, curve, resample, type Pt } from './shapes';
import { fill, line, type Ctx } from './brush';

/** Window light. Multiplied over the table: everything outside the panes gets a cool wash, plus leaf shadows. */

export function light(g: Ctx, w: number, h: number) {
  g.fillStyle = '#86a4dc';
  g.globalAlpha = 0.36;
  g.fillRect(0, 0, w, h);
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'destination-out';
  const u = Math.max(w, 1200) / 2100;
  const dx = [0.95, 0.32];
  const dy = [-0.42, 0.91];
  const o = [w * 0.12, h * 0.02];
  const pw = 420 * u + 60;
  const ph = 380;
  for (let i = -1; i < 5; i++) {
    for (let j = -1; j < 5; j++) {
      if (i > 3) continue;
      const q = [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1]
      ].map(([a, b]): Pt => {
        const s = (i + a) * pw - (a - 0.5) * 34;
        const t = (j + b) * ph - (b - 0.5) * 34;
        return [o[0] + dx[0] * s + dy[0] * t, o[1] + dx[1] * s + dy[1] * t];
      });
      const pane = resample(q, true, 40);
      const r = rng(i * 7 + j + 30);
      fill(
        g,
        pane.map(([x, y]) => [x + (r() - 0.5) * 4, y + (r() - 0.5) * 4]),
        '#000',
        1
      );
    }
  }
  g.globalCompositeOperation = 'destination-over';
  g.fillStyle = '#fffdf0';
  g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'source-over';
  g.save();
  g.translate(w * 0.97, -30);
  g.rotate(0.5);
  for (let b = 0; b < 4; b++) {
    const L = 420 + b * 60;
    const ang = 1.2 + b * 0.3;
    const stem = curve(
      [
        [0, 0],
        [Math.cos(ang) * L * 0.5 + 26, Math.sin(ang) * L * 0.5],
        [Math.cos(ang + 0.16) * L, Math.sin(ang + 0.16) * L]
      ],
      10
    );
    line(g, stem, { w: 8, c: '#86a4dc', a: 0.42 });
    for (let i = 5; i < stem.length; i += 2) {
      const s = i % 4 < 2 ? 1 : -1;
      const a = ang + s * 0.9;
      fill(
        g,
        blob(stem[i][0] + Math.cos(a) * 34, stem[i][1] + Math.sin(a) * 34, 38, 14, 0.05, i + b, a, 24),
        '#86a4dc',
        0.42
      );
    }
  }
  g.restore();
}

import { blob, box } from './shapes';
import { fill, hatch, ink, line, trace, type Ctx } from './brush';

/** The tray and the lid that covers a plate. */

export function tray(g: Ctx) {
  const o = box(0, 0, 400, 270, 46, 1.4, 3);
  const i = box(0, 2, 352, 222, 32, 1.2, 4);
  fill(g, o, '#c8372d');
  g.save();
  trace(g, o);
  g.clip();
  fill(g, box(8, 12, 372, 242, 38, 1.2, 4), '#8f1f1d', 0.5);
  g.restore();
  for (const s of [-1, 1]) {
    const h = box(s * 188, 0, 13, 78, 6, 0.4, 5);
    fill(g, h, '#5f1414');
    ink(g, h, { w: 2, seed: 2 });
  }
  fill(g, i, '#ffe9bd');
  g.save();
  trace(g, i);
  g.clip();
  hatch(g, i, '#d99a3a', { a: 0.28, gap: 17, w: 3, seed: 4, ang: 0.02 });
  for (let k = -5; k <= 5; k++) {
    line(
      g,
      [
        [k * 34, -120],
        [k * 34 + 2, 0],
        [k * 34, 120]
      ],
      { w: 3.4, c: '#e58c4a', a: 0.34, seed: k + 9 }
    );
  }
  fill(g, box(-4, -116, 380, 18, 6, 1, 2), '#5b2c1c', 0.28);
  fill(g, box(-178, 0, 16, 260, 6, 1, 2), '#5b2c1c', 0.2);
  g.restore();
  ink(g, i, { w: 2.6, seed: 5 });
  ink(g, o, { w: 4, seed: 6 });
  g.save();
  g.globalAlpha = 0.6;
  g.strokeStyle = '#ffb3a0';
  g.lineWidth = 5;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(-150, -124);
  g.lineTo(-40, -125);
  g.moveTo(-20, -125);
  g.lineTo(-6, -125);
  g.stroke();
  g.restore();
}

export function lid(g: Ctx) {
  const o = blob(0, 0, 176, 176, 0.006, 5);
  fill(g, o, '#e9f2f4');
  g.save();
  trace(g, o);
  g.clip();
  fill(g, blob(26, 32, 166, 160, 0.02, 6), '#8fa9c6', 0.5);
  fill(g, blob(-8, -10, 136, 134, 0.02, 7), '#f8fcfb', 0.85);
  hatch(g, o, '#6f8fb5', { a: 0.28, gap: 11, seed: 3 });
  g.restore();
  ink(g, blob(0, 0, 163, 163, 0.006, 8), { w: 6, c: '#2f6fae' });
  ink(g, o, { w: 4, seed: 4 });
  fill(g, blob(10, 13, 34, 34, 0.02, 3), '#4b6794', 0.4);
  fill(g, blob(0, 0, 32, 32, 0.02, 3), '#c8372d');
  fill(g, blob(-9, -10, 10, 7, 0.1, 3, -0.6), '#ffc3b2');
  ink(g, blob(0, 0, 32, 32, 0.02, 3), { w: 3, seed: 3 });
  g.save();
  g.globalAlpha = 0.9;
  g.strokeStyle = '#fff';
  g.lineCap = 'round';
  g.lineWidth = 9;
  g.beginPath();
  g.arc(0, 0, 112, 3.5, 4.3);
  g.stroke();
  g.restore();
}

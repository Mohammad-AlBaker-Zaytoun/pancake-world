import { box } from './shapes';
import { fill, ink, trace, type Ctx } from './brush';

/** A sheet of paper with a slightly uneven edge. */

export function paper(g: Ctx, w: number, h: number, seed: number) {
  const o = box(w / 2, h / 2, w - 22, h - 22, 5, 1.3, seed);
  fill(
    g,
    o.map(([x, y]) => [x + 6, y + 8]),
    '#27407c',
    0.3
  );
  fill(g, o, '#fffdf4');
  g.save();
  trace(g, o);
  g.clip();
  fill(g, box(w - 14, h / 2, 26, h, 4, 2, seed + 1), '#8fa9c6', 0.16);
  fill(g, box(w / 2, h - 14, w, 22, 4, 2, seed + 2), '#8fa9c6', 0.16);
  g.restore();
  ink(g, o, { w: 2.6, seed });
}

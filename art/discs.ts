import { TAU } from './random';
import { pts } from './shapes';

/** Where the pancakes lie on each plate. The syrup uses the same discs as its landscape. */

export type DishArt = 'normal' | 'berry' | 'banana' | 'cocoa' | 'ashta' | 'egg';
export type Stack = 2 | 3 | 5;

export interface Disc {
  x: number;
  y: number;
  r: number;
  /** Height, counted in pancakes. */
  z: number;
  /** Set for a half-moon: the direction it opens to. */
  half?: number;
}

export function discs(id: DishArt, n: Stack): Disc[] {
  const ring = (n: number, d: number, r: number, a0 = -0.6) =>
    Array.from({ length: n }, (_, i) => ({
      x: Math.cos(a0 + (i / n) * TAU) * d,
      y: Math.sin(a0 + (i / n) * TAU) * d,
      r,
      z: 1
    }));
  if (id === 'normal' || id === 'cocoa') {
    const o = pts([20, 26, -17, 14, 15, 3, -12, -9, 3, -18]).slice(5 - n);
    return o.map(([x, y], i) => ({ x, y, r: 118 - i * 1.5, z: i + 1 }));
  }
  if (id === 'egg') {
    const o = pts([16, 16, -14, 8, 10, -4, -7, -5, 0, -8]).slice(5 - n);
    return o.map(([x, y], i) => ({ x, y, r: 116, z: i + 1 }));
  }
  if (id === 'berry') {
    if (n === 5) return [...ring(5, 86, 55)];
    if (n === 3) return ring(3, 73, 68, -1.57);
    return ring(2, 70, 72, -0.5);
  }
  if (id === 'banana') {
    const g = { 2: 74, 3: 52, 5: 33 }[n];
    const r = { 2: 84, 3: 80, 5: 74 }[n];
    return Array.from({ length: n }, (_, i) => {
      const t = i - (n - 1) / 2;
      return { x: t * g, y: t * t * (n === 5 ? 5 : 9) - 8 - t * 9, r, z: 1 + i * 0.55 };
    });
  }
  return Array.from({ length: n }, (_, i) => {
    const a = -Math.PI / 2 + (n === 2 ? i * Math.PI : (i / n) * TAU);
    const d = { 2: 14, 3: 44, 5: 62 }[n];
    return {
      x: Math.cos(a) * d,
      y: Math.sin(a) * d,
      r: { 2: 104, 3: 82, 5: 62 }[n],
      z: 1,
      half: a + Math.PI / 2
    };
  });
}

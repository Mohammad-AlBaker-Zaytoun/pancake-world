import { blob } from './shapes';
import { specks, type Ctx } from './brush';
import { discs, type DishArt, type Stack } from './discs';
import { ashta, atayef, cake } from './pancakes';
import { plate, type PlateStyle } from './plates';
import * as topping from './toppings';

export interface DishLook {
  id: DishArt;
  plate: PlateStyle;
  seed: number;
}

type Berry = [x: number, y: number, kind: 'r' | 'b', size?: number];

/** Everything under the syrup. */
export function base(g: Ctx, p: DishLook, n: Stack) {
  plate(g, p.plate, p.seed);
  const D = discs(p.id, n);
  if (p.id === 'ashta') {
    D.forEach((d, i) => atayef(g, d.x, d.y, d.r, d.half ?? 0, i + 3));
    return;
  }
  D.forEach((d, i) => cake(g, d.x, d.y, d.r, p.seed + i * 5, p.id === 'cocoa' ? 'cocoa' : 'gold'));
}

/** Everything over the syrup. */
export function toppings(g: Ctx, p: DishLook, n: Stack, extra: boolean) {
  const D = discs(p.id, n);
  const t = D[D.length - 1];
  if (p.id === 'normal') {
    topping.butter(g, t.x - 4, t.y - 4, 1, 0.35);
    if (extra) topping.butter(g, t.x + 44, t.y + 40, 0.8, -0.5);
  }
  if (p.id === 'berry') {
    const spots: Berry[] = [
      [0, 4, 'r', 1.05],
      [-30, -20, 'b'],
      [27, -12, 'b'],
      [16, 34, 'b', 1.05],
      [-26, 26, 'r', 0.85],
      [112, 72, 'b'],
      [92, 98, 'r', 0.9],
      [-118, 60, 'b', 0.9],
      [-104, -84, 'r', 0.9],
      [-128, -52, 'b'],
      [36, -132, 'b']
    ];
    if (extra) {
      spots.push(
        [34, 14, 'r'],
        [-4, -36, 'r', 0.9],
        [58, -44, 'b'],
        [-62, 10, 'b'],
        [-34, 62, 'b', 0.9],
        [66, 40, 'r', 0.9],
        [122, -58, 'b'],
        [-60, -50, 'r', 0.85]
      );
    }
    topping.cream(g, 2, 6, 1.35, 3);
    spots.forEach(([x, y, k, s = 1], i) =>
      (k === 'r' ? topping.raspberry : topping.blueberry)(g, x, y, s, i + 1)
    );
    topping.leaf(g, 8, -36, -0.9, 0.8);
    topping.leaf(g, 30, -38, -0.2, 0.7);
  }
  if (p.id === 'banana') {
    const m = extra ? 7 : 4;
    for (let i = 0; i < m; i++) {
      const u = ((i - (m - 1) / 2) / (m - 1)) * 2;
      topping.banana(g, u * 84, u * u * 14 - 18 + (extra && i % 2 ? 30 : 0), 0.95, i + 1);
    }
    for (const [x, y, k] of [
      [-66, 40, 1],
      [-22, 42, 2],
      [26, 40, 3],
      [70, 46, 4],
      [2, -66, 5],
      [118, 58, 6],
      [-118, 66, 7],
      [-88, -78, 8]
    ]) {
      topping.walnut(g, x, y, 0.82, k);
    }
  }
  if (p.id === 'cocoa') {
    const m = extra ? 11 : 6;
    for (let i = 0; i < m; i++) {
      const a = i * 2.4 + 0.4;
      const d = 16 + i * 6.8;
      topping.hazelnut(g, t.x + Math.cos(a) * d, t.y + Math.sin(a) * d, 0.95, i + 1);
    }
    topping.shard(g, t.x - 46, t.y + 34, 0.5, 1.1);
    topping.shard(g, t.x + 48, t.y - 40, -0.6, 1.1, 2);
    topping.shard(g, t.x + 8, t.y - 58, 0.2, 0.9, 3);
    topping.hazelnut(g, 134, 66, 0.85, 9);
    topping.hazelnut(g, -138, -46, 0.85, 4);
  }
  if (p.id === 'ashta') {
    D.forEach((d, i) => ashta(g, d.x, d.y, d.r, d.half ?? 0, i + 3, extra));
    if (n !== 2) {
      topping.cream(g, 0, 0, n === 5 ? 0.62 : 0.55, 5);
      specks(g, blob(0, 0, 24, 20, 0.1, 3), ['#6f9a3a', '#4f7a2a', '#a3bf57'], 26, 2, 4, 8);
    }
    for (const [x, y, a] of [
      [-122, 48, 0.4],
      [120, 62, 2],
      [104, -92, 4],
      [-112, -70, 1],
      [6, 132, 3],
      [136, -14, 5]
    ]) {
      topping.petal(g, x, y, a, 2);
    }
  }
  if (p.id === 'egg') {
    topping.egg(g, t.x - 4, t.y - 2, extra ? 0.84 : 1, 3);
    if (extra) topping.egg(g, t.x + 62, t.y + 62, 0.72, 6);
    const z = blob(t.x, t.y, 112, 110, 0.03, 2);
    specks(g, z, ['#4f6f2c', '#7c8f3e', '#f3e2b0', '#8c3f22'], 90, 1.2, 3, 21);
    topping.leaf(g, t.x - 78, t.y + 52, 2.5, 1, '#4d8a3c');
    topping.leaf(g, t.x - 56, t.y + 74, 1.9, 0.9, '#5e9a45', 2);
    topping.tomato(g, 118, -72, 0.4, 0.95);
    topping.tomato(g, 132, -26, 1.6, 0.85);
    topping.tomato(g, -132, 48, 2.6, 0.85);
  }
}

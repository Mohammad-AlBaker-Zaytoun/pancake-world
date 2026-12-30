import { TAU, rng } from './random';
import { makeCanvas } from './canvas';
import { discs, type DishArt, type Stack } from './discs';

/** Height of the food on an N x N grid that reaches EXT plate units from the middle. */
export function terrain(id: DishArt, n: Stack, N: number, EXT: number) {
  const g = makeCanvas(N, N, true).g;
  g.setTransform(N / 2 / EXT, 0, 0, N / 2 / EXT, N / 2, N / 2);
  for (const d of discs(id, n)) {
    g.fillStyle = `rgb(${Math.round(d.z * 40)},0,0)`;
    g.beginPath();
    if (d.half !== undefined) g.arc(d.x, d.y, d.r, d.half + Math.PI, d.half + TAU);
    else g.arc(d.x, d.y, d.r * 0.97, 0, TAU);
    g.fill();
  }
  const px = g.getImageData(0, 0, N, N).data;
  const h = new Float32Array(N * N);
  const r = rng(id.length * 91 + n);
  const ph = Array.from({ length: 8 }, () => r() * TAU);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const i = y * N + x;
      const X = (x / N - 0.5) * 2 * EXT;
      const Y = (y / N - 0.5) * 2 * EXT;
      const R = Math.hypot(X, Y);
      let v = px[i * 4] / 40;
      v +=
        0.05 *
        (Math.sin(X * 0.07 + ph[0]) +
          Math.sin(Y * 0.08 + ph[1]) +
          Math.sin((X + Y) * 0.11 + ph[2]) +
          Math.sin((X - Y) * 0.13 + ph[3]));
      if (R > 140) v += Math.pow((R - 140) / 50, 2) * 1.6;
      if (R > 194) v = 50;
      h[i] = v;
    }
  }
  for (const d of discs(id, n)) {
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const X = (x / N - 0.5) * 2 * EXT - d.x;
        const Y = (y / N - 0.5) * 2 * EXT - d.y;
        const q = (X * X + Y * Y) / (d.r * d.r);
        if (q < 1 && Math.abs(px[(y * N + x) * 4] / 40 - d.z) < 0.03) h[y * N + x] -= 0.22 * q;
      }
    }
  } // slightly domed
  return h;
}

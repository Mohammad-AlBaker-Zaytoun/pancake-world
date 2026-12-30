import type { SyrupLook } from '../art/looks';
import { GRID, type Syrup } from './syrup';

const CELLS = GRID * GRID;
/** Side of the picture, in pixels. */
export const SYRUP_PICTURE = 640;

function smooth(from: number, to: number, v: number): number {
  let t = (v - from) / (to - from);
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  return t * t * (3 - 2 * t);
}

/** One round of blur, so the cells of the grid cannot be seen. */
function soften(from: Float32Array, to: Float32Array, x0: number, y0: number, x1: number, y1: number): void {
  for (let y = y0; y <= y1; y++) {
    for (let x = x0, i = y * GRID + x; x <= x1; x++, i++) {
      const near = from[i - 1] + from[i + 1] + from[i - GRID] + from[i + GRID];
      const far = from[i - GRID - 1] + from[i - GRID + 1] + from[i + GRID - 1] + from[i + GRID + 1];
      to[i] = (from[i] * 4 + near * 2 + far) / 16;
    }
  }
}

/** Paints syrup as flat ink and gouache, not as a photograph: one shade, a few brush lights, an ink edge. */
export class SyrupPainter {
  readonly canvas: HTMLCanvasElement;
  private readonly g: CanvasRenderingContext2D;
  private readonly image: ImageData;
  private readonly once = new Float32Array(CELLS);
  private readonly soft = new Float32Array(CELLS);
  private readonly slopeX = new Float32Array(CELLS);
  private readonly slopeY = new Float32Array(CELLS);

  constructor(private readonly look: SyrupLook) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.canvas.height = SYRUP_PICTURE;
    const g = this.canvas.getContext('2d');
    if (!g) throw new Error('This browser gave no 2D canvas');
    this.g = g;
    this.image = g.createImageData(SYRUP_PICTURE, SYRUP_PICTURE);
  }

  clear(): void {
    this.g.clearRect(0, 0, SYRUP_PICTURE, SYRUP_PICTURE);
    this.image.data.fill(0);
    for (const grid of [this.once, this.soft, this.slopeX, this.slopeY]) grid.fill(0);
  }

  paint(syrup: Syrup): void {
    const x0 = Math.max(1, syrup.area.x0 - 3);
    const y0 = Math.max(1, syrup.area.y0 - 3);
    const x1 = Math.min(GRID - 2, syrup.area.x1 + 3);
    const y1 = Math.min(GRID - 2, syrup.area.y1 + 3);
    if (x1 < x0) return;
    const { once, soft, slopeX, slopeY } = this;
    soften(syrup.height, once, x0, y0, x1, y1);
    soften(once, soft, x0, y0, x1, y1);
    for (let y = y0; y <= y1; y++) {
      for (let x = x0, i = y * GRID + x; x <= x1; x++, i++) {
        slopeX[i] = soft[i + 1] - soft[i - 1];
        slopeY[i] = soft[i + GRID] - soft[i - GRID];
      }
    }
    const zoom = SYRUP_PICTURE / GRID;
    const left = Math.floor((x0 - 1) * zoom);
    const top = Math.floor((y0 - 1) * zoom);
    const right = Math.min(SYRUP_PICTURE, Math.ceil((x1 + 2) * zoom));
    const bottom = Math.min(SYRUP_PICTURE, Math.ceil((y1 + 2) * zoom));
    this.fillPixels(left, top, right, bottom);
    this.g.putImageData(this.image, 0, 0, left, top, right - left, bottom - top);
  }

  private fillPixels(left: number, top: number, right: number, bottom: number): void {
    const { soft: h, slopeX, slopeY } = this;
    const data = this.image.data;
    const [thin, deep, edge] = this.look.rgb;
    const unit = GRID / SYRUP_PICTURE;
    const last = GRID - 2.01;
    for (let py = top; py < bottom; py++) {
      const fy = Math.min(last, Math.max(0, (py + 0.5) * unit - 0.5));
      const cy = fy | 0;
      const ty = fy - cy;
      for (let px = left; px < right; px++) {
        const fx = Math.min(last, Math.max(0, (px + 0.5) * unit - 0.5));
        const cx = fx | 0;
        const tx = fx - cx;
        const i = cy * GRID + cx;
        const o = (py * SYRUP_PICTURE + px) * 4;
        const a = h[i];
        const b = h[i + 1];
        const c = h[i + GRID];
        const d = h[i + GRID + 1];
        const wa = (1 - tx) * (1 - ty);
        const wb = tx * (1 - ty);
        const wc = (1 - tx) * ty;
        const wd = tx * ty;
        const v = a * wa + b * wb + c * wc + d * wd;
        if (v < 0.035 || a + b + c + d < 0.04) {
          data[o + 3] = 0;
          continue;
        }
        const nx = slopeX[i] * wa + slopeX[i + 1] * wb + slopeX[i + GRID] * wc + slopeX[i + GRID + 1] * wd;
        const ny = slopeY[i] * wa + slopeY[i + 1] * wb + slopeY[i + GRID] * wc + slopeY[i + GRID + 1] * wd;
        const lit = nx * 0.62 + ny * 0.78;
        const depth = Math.min(1, v * 1.25);
        let red = thin[0] + (deep[0] - thin[0]) * depth;
        let green = thin[1] + (deep[1] - thin[1]) * depth;
        let blue = thin[2] + (deep[2] - thin[2]) * depth;
        let alpha = 0.66 + 0.24 * depth;

        // the side away from the window, in one flat step
        const shade = smooth(-0.035, -0.06, lit) * 0.8;
        red *= 1 - 0.2 * shade;
        green *= 1 - 0.3 * shade;
        blue *= 1 - 0.3 * shade;
        alpha += (0.93 - alpha) * shade;

        // window light; the brush lifts now and then, so it is broken up
        const brush = Math.sin(px * 0.021 + py * 0.013) + Math.sin(px * 0.017 - py * 0.034 + 1.7);
        const light =
          smooth(0.026, 0.04, lit) *
            smooth(0.15, 0.175, v) *
            smooth(0.3, 0.265, v) *
            smooth(-0.35, -0.1, brush) +
          smooth(0.075, 0.095, lit) * smooth(0.2, 0.24, v) * smooth(0.3, 0.6, brush);
        if (light > 0) {
          const q = Math.min(1, light) * 0.95;
          red += (255 - red) * q;
          green += (243 - green) * q;
          blue += (206 - blue) * q;
          alpha += (0.96 - alpha) * q;
        }

        // the ink line where the syrup ends, as wide on a steep edge as on a flat one
        const rim = 0.045 + Math.hypot(nx, ny) * 0.3;
        const line = smooth(rim + 0.016, rim - 0.004, v);
        red += (edge[0] - red) * line;
        green += (edge[1] - green) * line;
        blue += (edge[2] - blue) * line;
        alpha += (0.95 - alpha) * line;
        data[o] = red;
        data[o + 1] = green;
        data[o + 2] = blue;
        data[o + 3] = alpha * smooth(0.035, 0.058, v) * 255;
      }
    }
  }
}

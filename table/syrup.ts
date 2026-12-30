import type { DishArt, Stack } from '../art/discs';
import { terrain } from '../art/terrain';
import { MAX_SYRUP_ML } from '../lib/tray';

/** Cells along one side of the grid. */
export const GRID = 168;
/** The grid reaches this far from the middle of the plate, in plate units (the rim is at 200). */
export const REACH = 210;
/** One jug, in millilitres. */
export const FULL_JUG = MAX_SYRUP_ML;

const HEIGHT_PER_ML = 62;
/** What stays behind as a film when the syrup has run on. */
const FILM = 0.1;
const CELLS = GRID * GRID;
const SIDES = [-1, 1, -GRID, GRID, -GRID - 1, -GRID + 1, GRID - 1, GRID + 1];
const SIDE_WEIGHT = [1, 1, 1, 1, 0.7, 0.7, 0.7, 0.7];

export interface Area {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

const NOWHERE: Area = { x0: GRID, y0: GRID, x1: 0, y1: 0 };

/**
 * Syrup as a thin liquid: a grid of heights that runs downhill over the pancakes, leaves a film behind
 * and stops when it is level.
 */
export class Syrup {
  readonly height = new Float32Array(CELLS);
  ml = 0;
  /** True while it is still running. */
  running = false;
  /** The cells that may hold syrup. Everything else is skipped. */
  area: Area = NOWHERE;

  private readonly change = new Float32Array(CELLS);
  private readonly flow = new Float32Array(8);
  private ground: Float32Array;

  constructor(
    private readonly dish: DishArt,
    stack: Stack
  ) {
    this.ground = terrain(dish, stack, GRID, REACH);
  }

  /** Another number of pancakes: the syrup stays and finds its way over the new shape. */
  setStack(stack: Stack): void {
    this.ground = terrain(this.dish, stack, GRID, REACH);
    this.running = this.ml > 0;
  }

  clear(): void {
    this.height.fill(0);
    this.ml = 0;
    this.running = false;
    this.area = NOWHERE;
  }

  /** Puts back syrup that was poured earlier. */
  restore(height: Float32Array, ml: number): void {
    this.height.set(height);
    this.ml = ml;
    this.running = false;
    this.area = { x0: 1, y0: 1, x1: GRID - 2, y1: GRID - 2 };
  }

  /** Pours at a point in plate units. Returns how much really landed on the plate. */
  pour(x: number, y: number, amount: number): number {
    const ml = Math.min(amount, FULL_JUG - this.ml);
    if (ml <= 0 || Math.hypot(x, y) > 184) return 0;
    const unit = GRID / (2 * REACH);
    const cx = (x + REACH) * unit;
    const cy = (y + REACH) * unit;
    const radius = 3.6;
    const cells: [cell: number, share: number][] = [];
    let sum = 0;
    for (let j = Math.floor(cy - radius); j <= cy + radius; j++) {
      for (let i = Math.floor(cx - radius); i <= cx + radius; i++) {
        const share = 1 - ((i - cx) ** 2 + (j - cy) ** 2) / (radius * radius);
        if (share > 0 && this.ground[j * GRID + i] < 40) {
          cells.push([j * GRID + i, share]);
          sum += share;
        }
      }
    }
    if (!sum) return 0;
    for (const [cell, share] of cells) this.height[cell] += (share / sum) * ml * HEIGHT_PER_ML;
    this.include({
      x0: Math.floor(cx - radius),
      y0: Math.floor(cy - radius),
      x1: Math.ceil(cx + radius),
      y1: Math.ceil(cy + radius)
    });
    this.ml += ml;
    this.running = true;
    return ml;
  }

  /** One small step of running downhill. */
  step(): void {
    const { height, ground, change, flow, area } = this;
    let moved = 0;
    for (let y = area.y0; y <= area.y1; y++) {
      for (let x = area.x0, i = y * GRID + x; x <= area.x1; x++, i++) {
        const here = height[i];
        if (here <= FILM) continue;
        const surface = ground[i] + here;
        let sum = 0;
        for (let k = 0; k < 8; k++) {
          const j = i + SIDES[k];
          // syrup clings: a dry pancake needs a little more push than a wet one
          const drop = surface - ground[j] - height[j] - (height[j] > 0.03 ? 0.004 : 0.05);
          flow[k] = drop > 0 ? Math.min(drop, 1.2) * SIDE_WEIGHT[k] : 0;
          sum += flow[k];
        }
        if (!sum) continue;
        const loose = here - FILM;
        const out = loose * Math.min(0.55, sum * 0.16 * (0.5 + loose * 1.6));
        if (out < 1e-5) continue;
        moved += out;
        change[i] -= out;
        for (let k = 0; k < 8; k++) if (flow[k]) change[i + SIDES[k]] += (out * flow[k]) / sum;
      }
    }
    for (let y = area.y0 - 1; y <= area.y1 + 1; y++) {
      for (let x = area.x0 - 1, i = y * GRID + x; x <= area.x1 + 1; x++, i++) {
        if (!change[i]) continue;
        height[i] += change[i];
        change[i] = 0;
      }
    }
    this.include({ x0: area.x0 - 1, y0: area.y0 - 1, x1: area.x1 + 1, y1: area.y1 + 1 });
    this.running = moved > 0.12;
  }

  /** Lets it run to the end at once. */
  settle(): void {
    for (let i = 0; i < 120 && this.running; i++) this.step();
  }

  private include({ x0, y0, x1, y1 }: Area): void {
    const a = this.area;
    this.area = {
      x0: Math.max(1, Math.min(a.x0, x0)),
      y0: Math.max(1, Math.min(a.y0, y0)),
      x1: Math.min(GRID - 2, Math.max(a.x1, x1)),
      y1: Math.min(GRID - 2, Math.max(a.y1, y1))
    };
  }
}

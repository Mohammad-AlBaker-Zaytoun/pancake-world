import type { DishSlug } from '../lib/menu';
import { layoutFor } from '../table/layout';
import { grain, type Ctx } from './brush';
import { makeCanvas, type AnyCanvas } from './canvas';
import type { Stack } from './discs';
import { base, toppings } from './dishes';
import { jug } from './jug';
import { light } from './light';
import { LOOKS } from './looks';
import { tableTop } from './table-top';
import { lid, tray } from './tableware';

/** One picture to draw. Jobs are plain data, so they can be sent to a worker. */
export type Job =
  | { kind: 'table'; tall: boolean; scale: number }
  | { kind: 'light'; tall: boolean }
  | {
      kind: 'dish';
      slug: DishSlug;
      layer: 'whole' | 'base' | 'top';
      stack: Stack;
      extra: boolean;
      scale: number;
    }
  | { kind: 'lid'; scale: number }
  | { kind: 'tray'; scale: number }
  | { kind: 'jug'; slug: DishSlug; tilt: number; full: number; scale: number };

/** Half the size of each picture, in the units it is drawn in. The origin is its middle. */
export const HALF = { dish: 214, lid: 186, jug: 160, trayX: 210, trayY: 145 } as const;

function sprite(halfX: number, halfY: number, scale: number, draw: (g: Ctx) => void): AnyCanvas {
  const { canvas, g } = makeCanvas(Math.ceil(halfX * 2 * scale), Math.ceil(halfY * 2 * scale));
  g.setTransform(scale, 0, 0, scale, halfX * scale, halfY * scale);
  draw(g);
  grain(g, canvas.width, canvas.height);
  return canvas;
}

function sheet(width: number, height: number, scale: number, draw: (g: Ctx) => void): AnyCanvas {
  const { canvas, g } = makeCanvas(Math.ceil(width * scale), Math.ceil(height * scale));
  g.setTransform(scale, 0, 0, scale, 0, 0);
  draw(g);
  return canvas;
}

export function draw(job: Job): AnyCanvas {
  switch (job.kind) {
    case 'table': {
      const { w, h } = layoutFor(job.tall);
      return sheet(w, h, job.scale, (g) => tableTop(g, job.tall));
    }
    case 'light': {
      const { w, h } = layoutFor(job.tall);
      return sheet(w, h, 0.5, (g) => light(g, w, h)); // soft shapes, half the size is plenty
    }
    case 'dish': {
      const look = LOOKS[job.slug];
      return sprite(HALF.dish, HALF.dish, job.scale, (g) => {
        if (job.layer !== 'top') base(g, look, job.stack);
        if (job.layer !== 'base') toppings(g, look, job.stack, job.extra);
      });
    }
    case 'lid':
      return sprite(HALF.lid, HALF.lid, job.scale, lid);
    case 'tray':
      return sprite(HALF.trayX, HALF.trayY, job.scale, tray);
    case 'jug':
      return sprite(HALF.jug, HALF.jug, job.scale, (g) => jug(g, job.tilt, LOOKS[job.slug].syrup, job.full));
  }
}

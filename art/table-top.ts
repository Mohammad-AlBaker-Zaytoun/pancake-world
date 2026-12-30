import { TALL, WIDE } from '../table/layout';
import { grain, type Ctx } from './brush';
import { cloth } from './cloth';
import { blueberry, raspberry, walnut } from './fruit';
import { butterdish, card, coffee, flowers, fork, juice, knife, napkin } from './props';

/** The table without its plates: cloth, napkins, cutlery and a few fallen berries. */
export function tableTop(g: Ctx, tall: boolean): void {
  if (tall) tallTable(g);
  else wideTable(g);
  grain(g, g.canvas.width, g.canvas.height, 0.55);
}

function wideTable(g: Ctx): void {
  cloth(g, WIDE.w, WIDE.h);
  napkin(g, 756, 838, -0.22, 1.24);
  napkin(g, 1748, 308, 0.2, 1.2);
  fork(g, 546, 330, -0.08, 1.02);
  knife(g, 1016, 330, 0.12, 1);
  fork(g, 1458, 850, 0.1, 1);
  coffee(g, WIDE.cup[0], WIDE.cup[1], 1.02);
  juice(g, 988, 606, 1.02);
  flowers(g, 1020, 54, 1.05);
  butterdish(g, 890, 1142, -0.12, 1);
  flowers(g, 2068, 640, 1.1);
  blueberry(g, 1494, 318, 1, 2);
  blueberry(g, 1526, 344, 1, 3);
  blueberry(g, 1488, 360, 1, 5);
  blueberry(g, 560, 606, 1, 4);
  blueberry(g, 1236, 540, 1, 6);
  raspberry(g, 1528, 300, 1, 2);
  raspberry(g, 590, 588, 1, 4);
  walnut(g, 1264, 562, 1, 2);
  if (WIDE.card) card(g, WIDE.card.x, WIDE.card.y, WIDE.card.turn, WIDE.card.w, WIDE.card.h);
}

function tallTable(g: Ctx): void {
  cloth(g, TALL.w, TALL.h);
  napkin(g, 526, 840, 0.3, 0.98);
  napkin(g, 178, 1166, -0.24, 0.98);
  coffee(g, TALL.cup[0], TALL.cup[1], 0.8);
  juice(g, 352, 1000, 0.56);
  flowers(g, 26, 170, 0.85);
  fork(g, 350, 1420, 1.45, 0.75);
  blueberry(g, 350, 640, 0.9, 2);
  blueberry(g, 372, 662, 0.9, 3);
  blueberry(g, 24, 664, 0.9, 4);
  raspberry(g, 344, 676, 0.9, 2);
}

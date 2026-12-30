/*
 * Two tables: a wide one and, for a screen taller than wide, a tall one. All numbers are table units;
 * a scale turns them into pixels so that the table always covers the screen.
 */

export interface TableLayout {
  w: number;
  h: number;
  /** Radius of a plate. */
  plate: number;
  /** Middle of each plate, in menu order. */
  spots: readonly (readonly [x: number, y: number])[];
  cup: readonly [x: number, y: number];
  /** Top left corner of the menu card (wide table) or of the shop sign (tall table). */
  heading: readonly [x: number, y: number];
  card?: { x: number; y: number; turn: number; w: number; h: number };
}

export const WIDE: TableLayout = {
  w: 2100,
  h: 1240,
  plate: 192,
  spots: [
    [776, 292],
    [1256, 256],
    [1742, 296],
    [738, 826],
    [1222, 828],
    [1700, 792]
  ],
  cup: [1480, 540],
  heading: [48, 48],
  card: { x: 1216, y: 1140, turn: -0.05, w: 270, h: 150 }
};

export const TALL: TableLayout = {
  w: 700,
  h: 1530,
  plate: 153,
  spots: [
    [180, 494],
    [522, 480],
    [176, 832],
    [526, 826],
    [180, 1172],
    [522, 1168]
  ],
  cup: [652, 196],
  heading: [40, 34]
};

export const layoutFor = (tall: boolean): TableLayout => (tall ? TALL : WIDE);

import { layoutFor, TALL, WIDE, type TableLayout } from './layout';

/** Everything that follows from the size of the window. */
export interface Screen {
  w: number;
  h: number;
  /** Taller than wide: the tall table, with the menu and the slips coming up from below. */
  tall: boolean;
  /** Pixels per table unit. */
  s: number;
  layout: TableLayout;
}

export interface Circle {
  x: number;
  y: number;
  r: number;
}

export interface Place {
  x: number;
  y: number;
  /** Scale. */
  s: number;
}

export function screenFor(w: number, h: number): Screen {
  const tall = w <= h;
  const layout = layoutFor(tall);
  return { w, h, tall, layout, s: tall ? w / layout.w : Math.max(w / layout.w, h / layout.h) };
}

/** Height of the paper slip on a tall screen. The style sheet has the same sum (--slip). */
export const slipHeight = (h: number) =>
  Math.round(Math.min(520, Math.max(Math.min(420, h * 0.66), h * 0.55)));

/** Where a plate lies when it is pulled close, and where the jug waits next to it. */
export function closeUp({ w, h, tall }: Screen): Circle & { jugX: number; jugY: number } {
  if (tall) {
    const room = h - slipHeight(h);
    const r = Math.min(w * 0.43, ((room - 26) / 2) * 0.97, 330);
    const x = Math.min(w / 2, r + 24);
    return { x, y: room / 2 + 3, r, jugX: Math.min(w - r * 0.27, w / 2 + r * 1.06), jugY: room - r * 0.2 };
  }
  const room = w - 446;
  const r = Math.min(h * 0.435, room * 0.375);
  const x = room * 0.43;
  return { x, y: h * 0.5, r, jugX: x + r * 1.18, jugY: h * 0.5 + r * 0.62 };
}

export const TRAY = { w: 400, h: 270 } as const;

/** The tray in front of you, while you read the bill. */
export function trayInFront({ w, h, tall }: Screen): Place {
  if (tall) {
    const room = h - slipHeight(h);
    return { x: w / 2, y: room / 2 + 4, s: Math.min(w / 440, (room - 40) / 290) };
  }
  return { x: (w - 440) / 2, y: h / 2, s: Math.min((w - 480) / 440, h / 330) };
}

/** The tray at the edge of the table, pulled up while you carry a plate to it. */
export function trayAtHand({ w, h, tall }: Screen): Place {
  return tall ? { x: w - 112, y: h + 18, s: 0.52 } : { x: w - 196, y: h - 14, s: 0.88 };
}

/** The tray at rest. On a short screen it slides down so that it does not lie on the last plate. */
export function trayAtRest(screen: Screen): Place {
  const place = trayAtHand(screen);
  if (screen.tall) return place;
  const half = (TRAY.h / 2) * place.s;
  const [, plateY] = WIDE.spots[WIDE.spots.length - 1];
  const freeFrom = (plateY + WIDE.plate) * screen.s + 48; // the plate, its label and the note on the tray
  const top = Math.max(place.y - half, Math.min(freeFrom, screen.h - 36));
  return { ...place, y: top + half };
}

export type TableSizes = Record<'wide' | 'tall', { w: number; h: number }>;
export const TABLE_SIZES: TableSizes = { wide: { w: WIDE.w, h: WIDE.h }, tall: { w: TALL.w, h: TALL.h } };

/**
 * Tells the style sheet how big the table is. This also runs as an inline script before the first paint,
 * from its own source text, so it must not use anything outside its own body.
 */
export function setScale(root: HTMLElement, sizes: TableSizes): void {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const tall = w <= h;
  const scale = tall ? w / sizes.tall.w : Math.max(w / sizes.wide.w, h / sizes.wide.h);
  root.style.setProperty('--s', String(scale));
  root.style.setProperty('--h', `${h}px`);
  root.classList.add('js');
  root.classList.toggle('tall', tall);
  root.classList.toggle('short', !tall && h < 760);
  root.classList.toggle('tiny', tall ? w < 360 : scale < 0.5);
}

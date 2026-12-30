import { getDish, isDishSlug, isPancakeCount } from './menu';
import type { PlateChoice } from './price';

export const MAX_LINES = 6;
export const MAX_QTY = 9;
export const MAX_SYRUP_ML = 60;
/** Longest saved picture of poured syrup, in characters. */
export const MAX_SYRUP_LENGTH = 60_000;

export interface TrayLine extends PlateChoice {
  id: string;
  /** Syrup poured on the plate, 0 to 60 ml. */
  ml: number;
  /** Where the syrup lies, in the drawing code's own format. Empty when there is none. */
  syrup: string;
  qty: number;
}

export type Tray = readonly TrayLine[];
export type NewLine = Omit<TrayLine, 'id' | 'qty'>;

export const EMPTY_TRAY: Tray = [];

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isQty(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) >= 1 && (value as number) <= MAX_QTY;
}

export function isSyrupMl(value: unknown): value is number {
  return typeof value === 'number' && value >= 0 && value <= MAX_SYRUP_ML;
}

export const isFull = (tray: Tray): boolean => tray.length >= MAX_LINES;

/** Adds a plate at the end. A full tray comes back unchanged, so check isFull first to tell the visitor. */
export function addLine(tray: Tray, line: TrayLine): Tray {
  return insertLine(tray, line, tray.length);
}

/** Puts a line back where it was, for undo. */
export function insertLine(tray: Tray, line: TrayLine, index: number): Tray {
  if (isFull(tray) || tray.some((other) => other.id === line.id)) return tray;
  return tray.toSpliced(Math.max(0, index), 0, line);
}

export function updateLine(tray: Tray, id: string, change: Partial<Omit<TrayLine, 'id'>>): Tray {
  return tray.map((line) => (line.id === id ? { ...line, ...change } : line));
}

export function removeLine(tray: Tray, id: string): Tray {
  return tray.filter((line) => line.id !== id);
}

/** Zero or less takes the plate off; more than nine stays at nine. */
export function setQty(tray: Tray, id: string, qty: number): Tray {
  return qty < 1 ? removeLine(tray, id) : updateLine(tray, id, { qty: Math.min(MAX_QTY, Math.floor(qty)) });
}

export function plateCount(tray: Tray): number {
  return tray.reduce((sum, line) => sum + line.qty, 0);
}

/** "5 pancakes, more berries, 12 ml maple syrup" */
export function describeLine({ slug, count, extra, ml }: PlateChoice & { ml: number }): string {
  const dish = getDish(slug);
  const rounded = Math.round(ml);
  return [
    `${count} pancakes`,
    ...(extra ? [dish.extra.label.toLowerCase()] : []),
    rounded ? `${rounded} ml ${dish.syrup.toLowerCase()}` : 'no syrup'
  ].join(', ');
}

const PRINTABLE_ASCII = /^[\x20-\x7e]*$/;

/** Returns null when the plate itself is unusable. A bad syrup picture only loses the syrup. */
function readLine(value: unknown): TrayLine | null {
  if (!isRecord(value)) return null;
  const { id, slug, count, extra, ml, syrup, qty } = value;
  if (typeof id !== 'string' || !id || id.length > 64) return null;
  if (!isDishSlug(slug) || !isPancakeCount(count) || typeof extra !== 'boolean' || !isQty(qty)) return null;

  const hasSyrup =
    isSyrupMl(ml) &&
    ml > 0 &&
    typeof syrup === 'string' &&
    syrup.length > 0 &&
    syrup.length <= MAX_SYRUP_LENGTH &&
    PRINTABLE_ASCII.test(syrup);
  return { id, slug, count, extra, qty, ml: hasSyrup ? ml : 0, syrup: hasSyrup ? syrup : '' };
}

const SAVE_VERSION = 1;

export function serializeTray(tray: Tray): string {
  return JSON.stringify({ version: SAVE_VERSION, lines: tray });
}

/** Reads a saved tray and keeps every line that is still valid. Never throws. */
export function parseTray(saved: string | null): Tray {
  if (!saved) return EMPTY_TRAY;
  let data: unknown;
  try {
    data = JSON.parse(saved);
  } catch {
    return EMPTY_TRAY;
  }
  if (!isRecord(data) || data.version !== SAVE_VERSION || !Array.isArray(data.lines)) return EMPTY_TRAY;

  const seen = new Set<string>();
  const lines: TrayLine[] = [];
  for (const value of data.lines) {
    const line = readLine(value);
    if (!line || seen.has(line.id)) continue;
    seen.add(line.id);
    lines.push(line);
    if (lines.length === MAX_LINES) break;
  }
  return lines;
}

import { COUNT_PRICE_CENTS, getDish, type DishSlug, type PancakeCount } from './menu';

/** What decides the price of one plate. Syrup is free. */
export interface PlateChoice {
  slug: DishSlug;
  count: PancakeCount;
  extra: boolean;
}

export function plateCents({ slug, count, extra }: PlateChoice): number {
  const dish = getDish(slug);
  return dish.cents + COUNT_PRICE_CENTS[count] + (extra ? dish.extra.cents : 0);
}

export function lineCents(line: PlateChoice & { qty: number }): number {
  return plateCents(line) * line.qty;
}

export function totalCents(lines: readonly (PlateChoice & { qty: number })[]): number {
  return lines.reduce((sum, line) => sum + lineCents(line), 0);
}

export function formatMoney(cents: number): string {
  const amount = Math.abs(cents);
  const text = `$${Math.floor(amount / 100)}.${String(amount % 100).padStart(2, '0')}`;
  return cents < 0 ? `\u2212${text}` : text;
}

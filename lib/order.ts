import { isDishSlug, isPancakeCount, type DishSlug, type PancakeCount } from './menu';
import { lineCents, totalCents } from './price';
import { isQty, isRecord, isSyrupMl, MAX_LINES } from './tray';

export interface OrderLine {
  slug: DishSlug;
  count: PancakeCount;
  extra: boolean;
  ml: number;
  qty: number;
}

export interface OrderRequest {
  lines: OrderLine[];
  /** The total the visitor saw. The server refuses the order if its own total differs. */
  totalCents: number;
}

export interface DemoReceipt {
  demo: true;
  /** For example DEMO-7KQ2MX. */
  ticket: string;
  lines: (OrderLine & { cents: number })[];
  totalCents: number;
}

export type OrderErrorCode = 'bad-request' | 'too-large' | 'invalid-order' | 'price-changed';
export interface OrderErrorBody {
  error: { code: OrderErrorCode; message: string };
}

type Checked = { ok: true; order: OrderRequest } | { ok: false; code: OrderErrorCode; message: string };

const refuse = (message: string, code: OrderErrorCode = 'invalid-order'): Checked => ({
  ok: false,
  code,
  message
});

/** Checks an order that came from outside. Prices are always worked out here, never taken from the sender. */
export function checkOrder(body: unknown): Checked {
  if (!isRecord(body) || !Array.isArray(body.lines)) return refuse('The order needs a list of plates.');
  if (!body.lines.length) return refuse('The tray is empty.');
  if (body.lines.length > MAX_LINES) return refuse(`A tray holds at most ${MAX_LINES} plates.`);

  const lines: OrderLine[] = [];
  for (const [index, value] of body.lines.entries()) {
    const line = readOrderLine(value);
    if (!line) return refuse(`Plate ${index + 1} is not on the menu or has a wrong amount.`);
    lines.push(line);
  }

  const total = totalCents(lines);
  if (body.totalCents !== total) {
    return refuse('The prices have changed. Reload the page to see the new total.', 'price-changed');
  }
  return { ok: true, order: { lines, totalCents: total } };
}

function readOrderLine(value: unknown): OrderLine | null {
  if (!isRecord(value)) return null;
  const { slug, count, extra, ml, qty } = value;
  if (!isDishSlug(slug) || !isPancakeCount(count) || typeof extra !== 'boolean') return null;
  if (!isSyrupMl(ml) || !isQty(qty)) return null;
  return { slug, count, extra, ml, qty };
}

export function makeReceipt({ lines, totalCents }: OrderRequest, ticket: string): DemoReceipt {
  return {
    demo: true,
    ticket,
    lines: lines.map((line) => ({ ...line, cents: lineCents(line) })),
    totalCents
  };
}

/** No 0/O or 1/I, so a ticket can be read out loud. 32 letters divide 256 evenly, so none is favoured. */
const TICKET_LETTERS = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

export function makeTicket(random: Uint8Array = crypto.getRandomValues(new Uint8Array(6))): string {
  return `DEMO-${Array.from(random, (byte) => TICKET_LETTERS[byte % 32]).join('')}`;
}

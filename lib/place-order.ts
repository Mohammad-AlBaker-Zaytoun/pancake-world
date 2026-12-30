import type { DemoReceipt, OrderErrorCode, OrderLine, OrderRequest } from './order';
import { totalCents } from './price';
import { isRecord } from './tray';

export type OrderFailure = OrderErrorCode | 'offline' | 'server';
export type OrderResult =
  { ok: true; receipt: DemoReceipt } | { ok: false; reason: OrderFailure; message: string };

const TIMEOUT_MS = 10_000;

/** Sends the demo order to our own server. Nothing is stored or charged. Never throws. */
export async function placeOrder(
  tray: readonly OrderLine[],
  send: typeof fetch = fetch
): Promise<OrderResult> {
  // Picked by hand so the syrup picture stays in the browser.
  const lines = tray.map(({ slug, count, extra, ml, qty }) => ({ slug, count, extra, ml, qty }));
  const order: OrderRequest = { lines, totalCents: totalCents(lines) };

  let response: Response;
  try {
    response = await send('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(order),
      signal: AbortSignal.timeout(TIMEOUT_MS)
    });
  } catch {
    return {
      ok: false,
      reason: 'offline',
      message: 'The kitchen did not answer. Check your connection and try again.'
    };
  }

  const body: unknown = await response.json().catch(() => null);
  if (response.ok && isRecord(body) && body.demo === true && typeof body.ticket === 'string') {
    return { ok: true, receipt: body as unknown as DemoReceipt };
  }
  if (isRecord(body) && isRecord(body.error) && typeof body.error.message === 'string') {
    return { ok: false, reason: body.error.code as OrderErrorCode, message: body.error.message };
  }
  return { ok: false, reason: 'server', message: 'Something went wrong in the kitchen. Please try again.' };
}

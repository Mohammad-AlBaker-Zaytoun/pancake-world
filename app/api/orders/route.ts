import { checkOrder, makeReceipt, makeTicket, type OrderErrorBody, type OrderErrorCode } from '@/lib/order';

/** Six plates need well under 1 KB. */
const MAX_BODY_BYTES = 4096;

const STATUS: Record<OrderErrorCode, number> = {
  'bad-request': 400,
  'too-large': 413,
  'invalid-order': 422,
  'price-changed': 409
};

const headers = { 'Cache-Control': 'no-store' };

function fail(code: OrderErrorCode, message: string): Response {
  const body: OrderErrorBody = { error: { code, message } };
  return Response.json(body, { status: STATUS[code], headers });
}

/** Stops reading as soon as the body is too long, whatever Content-Length claims. */
async function readBody(request: Request): Promise<string | null> {
  if (!request.body) return '';
  const decoder = new TextDecoder();
  let size = 0;
  let text = '';
  for await (const chunk of request.body) {
    size += chunk.byteLength;
    if (size > MAX_BODY_BYTES) return null;
    text += decoder.decode(chunk, { stream: true });
  }
  return text + decoder.decode();
}

/** Demo order: checks the tray, works out the price and answers. It stores nothing and sends nothing. */
export async function POST(request: Request): Promise<Response> {
  let body: unknown;
  try {
    const text = await readBody(request);
    if (text === null) return fail('too-large', 'The order is too large.');
    body = JSON.parse(text);
  } catch {
    return fail('bad-request', 'The order could not be read.');
  }

  const checked = checkOrder(body);
  if (!checked.ok) return fail(checked.code, checked.message);
  return Response.json(makeReceipt(checked.order, makeTicket()), { status: 200, headers });
}

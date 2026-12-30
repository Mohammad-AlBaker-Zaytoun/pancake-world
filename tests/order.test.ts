import { describe, expect, it, vi } from 'vitest';
import { POST } from '@/app/api/orders/route';
import { makeTicket } from '@/lib/order';
import { placeOrder } from '@/lib/place-order';
import { line } from './fixtures';

const post = (body: string) => POST(new Request('http://localhost/api/orders', { method: 'POST', body }));
const plate = { slug: 'normal-pancake', count: 5, extra: true, ml: 12, qty: 2 };
const status = async (order: unknown) => (await post(JSON.stringify(order))).status;

describe('order route', () => {
  it('answers with a demo receipt', async () => {
    const response = await post(JSON.stringify({ lines: [plate], totalCents: 1018 }));
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(await response.json()).toEqual({
      demo: true,
      ticket: expect.stringMatching(/^DEMO-[2-9A-HJ-NP-Z]{6}$/),
      lines: [{ ...plate, cents: 1018 }],
      totalCents: 1018
    });
  });
  it('does not repeat unknown fields back', async () => {
    const response = await post(JSON.stringify({ lines: [{ ...plate, note: 'hi' }], totalCents: 1018 }));
    expect(await response.text()).not.toContain('hi');
  });
  it('refuses a total that is not its own', async () => {
    expect(await status({ lines: [plate], totalCents: 1 })).toBe(409);
  });
  it.each(['', '{', '\u0000'])('refuses unreadable text %#', async (text) => {
    expect((await post(text)).status).toBe(400);
  });
  it.each([
    null,
    [],
    {},
    { lines: [] },
    { lines: Array(7).fill(plate) },
    { lines: [null] },
    { lines: [{ ...plate, slug: '__proto__' }] },
    { lines: [{ ...plate, count: 4 }] },
    { lines: [{ ...plate, extra: 'yes' }] },
    { lines: [{ ...plate, qty: -1 }] },
    { lines: [{ ...plate, qty: 0.5 }] },
    { lines: [{ ...plate, ml: 1e9 }] }
  ])('refuses a wrong order (%#)', async (order) => expect(await status(order)).toBe(422));
  it('refuses a huge body', async () => expect((await post(' '.repeat(5000))).status).toBe(413));
  it('draws tickets from every byte value', () => {
    expect(makeTicket(new Uint8Array([0, 31, 32, 255, 7, 8]))).toBe('DEMO-2Z2Z9A');
  });
});

describe('placeOrder', () => {
  it('sends the plates without the syrup picture', async () => {
    const send = vi.fn((_: unknown, init?: RequestInit) => post(String(init?.body)));
    const result = await placeOrder([line({ ml: 3, syrup: 'PICTURE', qty: 2 })], send as typeof fetch);
    expect(result).toMatchObject({ ok: true, receipt: { totalCents: 598 } });
    expect(String(send.mock.calls[0][1]?.body)).not.toContain('PICTURE');
  });
  it('passes on what the server refused', async () => {
    const result = await placeOrder([], ((_: unknown, init: RequestInit) =>
      post(String(init.body))) as typeof fetch);
    expect(result).toEqual({ ok: false, reason: 'invalid-order', message: 'The tray is empty.' });
  });
  it('explains a lost connection', async () => {
    const result = await placeOrder([line()], () => Promise.reject(new TypeError('failed')));
    expect(result).toMatchObject({ ok: false, reason: 'offline' });
  });
  it('survives an answer that is not JSON', async () => {
    const result = await placeOrder([line()], async () => new Response('<h1>502</h1>', { status: 502 }));
    expect(result).toMatchObject({ ok: false, reason: 'server' });
  });
});

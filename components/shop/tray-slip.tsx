'use client';

import { useEffect, useRef, useState } from 'react';
import { getDish } from '@/lib/menu';
import type { DemoReceipt } from '@/lib/order';
import { placeOrder } from '@/lib/place-order';
import { formatMoney, lineCents, totalCents } from '@/lib/price';
import { describeLine, EMPTY_TRAY, insertLine, MAX_QTY, setQty, type Tray, type TrayLine } from '@/lib/tray';
import { trayStore } from '@/lib/tray-store';
import type { BreakfastTable } from '@/table/breakfast-table';
import { InPageLink } from './in-page-link';
import type { ShowToast } from './toast';
import { Slip } from './slip';

interface TraySlipProps {
  tray: Tray;
  table: BreakfastTable | null;
  takeFocus: boolean;
  toast: ShowToast;
  onChange(line: TrayLine): void;
  onClose(): void;
}

export function TraySlip({ tray, table, takeFocus, toast, onChange, onClose }: TraySlipProps) {
  const [receipt, setReceipt] = useState<DemoReceipt | null>(null);
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState('');

  const here = useRef(false);

  useEffect(() => {
    here.current = true;
    return () => {
      here.current = false;
      table?.sendTray(false);
    };
  }, [table]);

  async function order() {
    if (sending) return;
    toast('');
    setSending(true);
    setProblem('');
    const result = await placeOrder(tray);
    // Whoever walks away before the ticket is there keeps the tray.
    if (!here.current) return;
    setSending(false);
    if (!result.ok) {
      setProblem(result.message);
      return;
    }
    table?.sendTray(true);
    trayStore.update(() => EMPTY_TRAY);
    setReceipt(result.receipt);
  }

  const back = (
    <InPageLink className={tray.length ? 'link' : 'go'} href="/" act={onClose}>
      Back to the table
    </InPageLink>
  );

  if (receipt) return <Ticket receipt={receipt} onClose={onClose} />;
  if (!tray.length) {
    return (
      <Slip key="empty" title="Your tray is empty" takeFocus={takeFocus} actions={back}>
        <p>Pull a plate close and pour the syrup, or drop a plate straight on the tray.</p>
      </Slip>
    );
  }
  return (
    <Slip
      key="tray"
      title="Your tray"
      takeFocus={takeFocus}
      actions={
        <>
          {problem && (
            <p className="problem" role="alert">
              {problem}
            </p>
          )}
          <div className="total">
            <span>Total</span>
            <span>{formatMoney(totalCents(tray))}</span>
          </div>
          <button type="button" className="go" aria-disabled={sending} onClick={order}>
            {sending ? 'Ordering' : 'Order'}
          </button>
          <p className="demo">Demo shop: nothing is sent or charged.</p>
          <div className="pair">{back}</div>
        </>
      }
    >
      <ul className="lines">
        {tray.map((line, index) => (
          <Line
            key={line.id}
            line={line}
            index={index}
            table={table}
            locked={sending}
            toast={toast}
            onChange={onChange}
          />
        ))}
      </ul>
    </Slip>
  );
}

interface LineProps extends Pick<TraySlipProps, 'table' | 'toast' | 'onChange'> {
  line: TrayLine;
  index: number;
  /** While the order is on its way, so the ticket and the tray cannot differ. */
  locked: boolean;
}

function Line({ line, index, table, locked, toast, onChange }: LineProps) {
  const { id, slug, qty } = line;
  const { name } = getDish(slug);
  const picture = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = picture.current;
    return canvas && table ? table.showOnPaper(id, canvas) : undefined;
  }, [table, id]);

  function less(button: HTMLElement) {
    trayStore.update((tray) => setQty(tray, id, qty - 1));
    if (qty > 1) return;
    // the button goes away with its line, so the focus moves to the title of the slip
    button.closest('.slip')?.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });
    toast(`${name} is off the tray.`, {
      label: 'Put it back',
      run: () => trayStore.update((tray) => insertLine(tray, line, index))
    });
  }

  return (
    <li>
      <canvas ref={picture} width={124} height={124} aria-hidden="true" />
      <strong>
        {name}
        <span>{describeLine(line)}</span>
      </strong>
      <b>{formatMoney(lineCents(line))}</b>
      <div className="qty">
        <button
          type="button"
          className="round"
          aria-label={`${qty > 1 ? 'One less' : 'Take off'}: ${name}`}
          disabled={locked}
          onClick={(e) => less(e.currentTarget)}
        >
          −
        </button>
        <output aria-label={`How many: ${name}`}>{qty}</output>
        <button
          type="button"
          className="round"
          aria-label={`One more: ${name}`}
          disabled={locked}
          aria-disabled={qty >= MAX_QTY}
          onClick={() => trayStore.update((tray) => setQty(tray, id, Math.min(MAX_QTY, qty + 1)))}
        >
          +
        </button>
        <button
          type="button"
          className="link"
          aria-label={`Change ${name}`}
          disabled={locked}
          onClick={() => onChange(line)}
        >
          Change
        </button>
      </div>
    </li>
  );
}

function Ticket({ receipt, onClose }: { receipt: DemoReceipt; onClose(): void }) {
  return (
    <Slip
      key="ticket"
      title="Off to the kitchen"
      takeFocus
      actions={
        <button type="button" className="go" onClick={onClose}>
          Set a new tray
        </button>
      }
    >
      <p>Ticket {receipt.ticket}</p>
      {receipt.lines.map((line, i) => (
        <div className="row" key={i}>
          <span>
            {line.qty} × {getDish(line.slug).name}
          </span>
          <b>{formatMoney(line.cents)}</b>
        </div>
      ))}
      <div className="row price">
        <span>Total</span>
        <b>{formatMoney(receipt.totalCents)}</b>
      </div>
      <p>This is a demo shop, so nothing was sent to a kitchen and nothing was charged.</p>
    </Slip>
  );
}

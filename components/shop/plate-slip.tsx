'use client';

import { useEffect, useState, type CSSProperties } from 'react';
import { LOOKS } from '@/art/looks';
import {
  COUNT_PRICE_CENTS,
  DEFAULT_COUNT,
  getDish,
  PANCAKE_COUNTS,
  type DishSlug,
  type PancakeCount
} from '@/lib/menu';
import { formatMoney, plateCents } from '@/lib/price';
import { MAX_SYRUP_ML, type TrayLine } from '@/lib/tray';
import type { BreakfastTable } from '@/table/breakfast-table';
import { InPageLink } from './in-page-link';
import { Slip } from './slip';

interface PlateSlipProps {
  slug: DishSlug;
  table: BreakfastTable | null;
  /** The line on the tray that is being changed, if any. */
  line: TrayLine | null;
  /** How much syrup is on the plate now. */
  ml: number;
  takeFocus: boolean;
  onPut(count: PancakeCount, extra: boolean): void;
  onNext(): void;
  onClose(): void;
}

export function PlateSlip({ slug, table, line, ml, takeFocus, onPut, onNext, onClose }: PlateSlipProps) {
  const dish = getDish(slug);
  const [count, setCount] = useState<PancakeCount>(line?.count ?? DEFAULT_COUNT);
  const [extra, setExtra] = useState(line?.extra ?? false);
  const [start] = useState(line);

  useEffect(() => {
    table?.openPlate({
      slug,
      count: start?.count ?? DEFAULT_COUNT,
      extra: start?.extra ?? false,
      poured: start ? { ml: start.ml, syrup: start.syrup } : undefined,
      fromTray: start !== null
    });
  }, [table, slug, start]);

  useEffect(() => table?.setServing(count, extra), [table, count, extra]);

  const shown = Math.round(ml);
  return (
    <Slip
      title={dish.name}
      takeFocus={takeFocus}
      actions={
        <>
          <button type="button" className="go needs-js" disabled={!table} onClick={() => onPut(count, extra)}>
            {line ? 'Save the plate' : 'Put on the tray'} {formatMoney(plateCents({ slug, count, extra }))}
          </button>
          <div className="pair">
            <InPageLink className="link" href={line ? '/tray' : '/'} act={onClose}>
              {line ? 'Back to the tray' : 'Put it back'}
            </InPageLink>
            {!line && (
              <button type="button" className="link needs-js" onClick={onNext}>
                Next plate
              </button>
            )}
          </div>
        </>
      }
    >
      <p>{dish.text}</p>
      <p className="contains">Contains {dish.contains}.</p>
      <fieldset>
        <legend>How many pancakes</legend>
        <div className="counts">
          {PANCAKE_COUNTS.map((n) => (
            <label key={n}>
              <input type="radio" name="count" value={n} checked={n === count} onChange={() => setCount(n)} />
              <span>
                {n}
                <i> pancakes</i>
                <small>{formatMoney(dish.cents + COUNT_PRICE_CENTS[n])}</small>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <label className="extra">
        <input type="checkbox" checked={extra} onChange={(e) => setExtra(e.target.checked)} />
        <i />
        {dish.extra.label}
        <b>+{formatMoney(dish.extra.cents)}</b>
      </label>
      <div className="row">
        <b>{dish.syrup}</b>
        <span>{shown ? `${shown} ml, free` : 'none yet, free'}</span>
      </div>
      <div className="gauge" aria-hidden="true" style={{ '--syrup': LOOKS[slug].syrup.css } as CSSProperties}>
        <i style={{ transform: `scaleX(${ml / MAX_SYRUP_ML})` }} />
      </div>
      <div className="pair needs-js">
        <button
          type="button"
          className="link"
          disabled={!table || ml >= MAX_SYRUP_ML}
          onClick={() => table?.pourByItself()}
        >
          Pour it for me
        </button>
        <button type="button" className="link" disabled={!shown} onClick={() => table?.clearSyrup()}>
          Start the syrup again
        </button>
      </div>
    </Slip>
  );
}

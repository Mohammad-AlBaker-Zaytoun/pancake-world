'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';
import { BreakfastTable, type TableEvents } from '@/table/breakfast-table';

export interface TableRefs {
  stage: RefObject<HTMLElement | null>;
  canvas: RefObject<HTMLCanvasElement | null>;
  jug: RefObject<HTMLButtonElement | null>;
  hint: RefObject<HTMLParagraphElement | null>;
}

/**
 * Sets the drawn table under the page. Without a canvas there is no table, and the page stays what it is:
 * a menu with links, slips and a tray.
 */
export function useTable(
  { stage, canvas, jug, hint }: TableRefs,
  events: TableEvents
): BreakfastTable | null {
  const [table, setTable] = useState<BreakfastTable | null>(null);
  const latest = useRef(events);

  useEffect(() => {
    latest.current = events;
  });

  useEffect(() => {
    if (!stage.current || !canvas.current || !jug.current || !hint.current) return;
    const root = stage.current;
    const parts = {
      stage: root,
      canvas: canvas.current,
      jug: jug.current,
      hint: hint.current,
      plateLink: (slug: string) => root.querySelector<HTMLElement>(`[data-plate="${slug}"]`)
    };
    let made: BreakfastTable;
    try {
      made = new BreakfastTable(parts, {
        opened: (slug) => latest.current.opened(slug),
        dropped: (slug, from) => latest.current.dropped(slug, from),
        tappedAway: () => latest.current.tappedAway(),
        carrying: (yes) => latest.current.carrying(yes),
        poured: (ml) => latest.current.poured(ml),
        ready: () => latest.current.ready()
      });
    } catch (error) {
      console.error(error);
      return;
    }
    setTable(made);
    return () => {
      made.dispose();
      setTable(null);
    };
  }, [stage, canvas, jug, hint]);

  return table;
}

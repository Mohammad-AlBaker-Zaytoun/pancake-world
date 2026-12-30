'use client';

import { useEffect, useRef } from 'react';
import { paper } from '@/art/paper';

/** The sheet of paper behind a card. It is drawn again when the card changes size. */
export function Paper({ seed }: { seed: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const card = canvas?.parentElement;
    if (!canvas || !card) return;
    const draw = () => {
      const w = card.offsetWidth;
      const h = card.offsetHeight;
      const g = canvas.getContext('2d');
      if (!w || !h || !g) return;
      const scale = Math.min(2, devicePixelRatio || 1);
      canvas.width = w * scale;
      canvas.height = h * scale;
      g.scale(scale, scale);
      paper(g, w, h, seed);
      card.dataset.paper = 'drawn';
    };
    const watcher = new ResizeObserver(draw);
    watcher.observe(card);
    return () => watcher.disconnect();
  }, [seed]);

  return <canvas ref={ref} className="paper" aria-hidden="true" />;
}

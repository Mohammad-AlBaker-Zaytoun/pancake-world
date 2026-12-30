'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { Paper } from './paper';

interface SlipProps {
  title: string;
  children?: ReactNode;
  /** The buttons at the bottom, always in view. */
  actions: ReactNode;
  /** False for a page that opens with this slip: then the focus stays where the browser put it. */
  takeFocus: boolean;
}

/** A slip of paper with something to read or to choose. */
export function Slip({ title, children, actions, takeFocus }: SlipProps) {
  const heading = useRef<HTMLHeadingElement>(null);
  const wanted = useRef(takeFocus);

  useEffect(() => {
    if (wanted.current) heading.current?.focus({ preventScroll: true });
  }, []);

  return (
    <section className="slip" role="dialog" aria-labelledby="slip-title">
      <Paper seed={4} />
      <div className="slip-text">
        <h1 id="slip-title" ref={heading} tabIndex={-1}>
          {title}
        </h1>
        {children}
      </div>
      <div className="slip-actions">{actions}</div>
    </section>
  );
}

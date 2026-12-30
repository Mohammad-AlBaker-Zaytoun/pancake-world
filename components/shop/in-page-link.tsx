import type { ComponentPropsWithRef, MouseEvent } from 'react';

interface InPageLinkProps extends Omit<ComponentPropsWithRef<'a'>, 'onClick'> {
  href: string;
  act(): void;
}

/**
 * A real link whose plain click is handled on the page, so nothing has to load. A click that opens a new
 * tab stays with the browser, and before the code arrives the link simply works.
 */
export function InPageLink({ act, ...rest }: InPageLinkProps) {
  function onClick(e: MouseEvent) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
    e.preventDefault();
    act();
  }
  return <a {...rest} onClick={onClick} />;
}

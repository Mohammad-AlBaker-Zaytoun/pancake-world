'use client';

import { usePathname } from 'next/navigation';
import { useSyncExternalStore } from 'react';
import { findDish, type DishSlug } from '@/lib/menu';

/** What the address says is in front of you. */
export type View =
  { kind: 'table' } | { kind: 'plate'; slug: DishSlug } | { kind: 'about' } | { kind: 'tray' };

/** What we remember with an entry in the browser's history. */
interface Step {
  /** This step was taken inside the shop, so Back leads to the table or the tray and not to another site. */
  inside?: boolean;
  /** The line on the tray that is being changed. */
  line?: string;
}

export const plateAddress = (slug: DishSlug) => `/product/${slug}`;

function viewOf(path: string): View {
  if (path === '/about') return { kind: 'about' };
  if (path === '/tray') return { kind: 'tray' };
  const dish = path.startsWith('/product/') ? findDish(path.slice('/product/'.length)) : undefined;
  return dish ? { kind: 'plate', slug: dish.slug as DishSlug } : { kind: 'table' };
}

const step = () => (window.history.state ?? {}) as Step;
const never = () => () => {};

export function useAddress(): { view: View; line: string | null } {
  const view = viewOf(usePathname());
  const line = useSyncExternalStore(
    never,
    () => step().line ?? null,
    () => null
  );
  return { view, line };
}

export function go(path: string, line?: string): void {
  window.history.pushState({ inside: true, line } satisfies Step, '', path);
}

/** Another plate instead of this one: Back still leads to the table. */
export function goInstead(path: string): void {
  window.history.replaceState({ inside: step().inside } satisfies Step, '', path);
}

export function goBack(): void {
  if (step().inside) window.history.back();
  else window.history.replaceState({}, '', '/');
}

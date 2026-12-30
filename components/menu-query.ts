'use client';

import { useSyncExternalStore } from 'react';
import { EMPTY_QUERY, menuQueryString, parseMenuQuery, type MenuQuery } from '@/lib/search';

/*
 * The search, taste and sort of the menu. They start from the address and are written back to it a moment
 * after the last change, so a filtered table can be shared and survives a reload.
 */

let query: MenuQuery | null = null;
let writing: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

const read = () => (query ??= parseMenuQuery(new URLSearchParams(window.location.search)));

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setMenuQuery(change: Partial<MenuQuery>): void {
  query = { ...read(), ...change };
  for (const listener of listeners) listener();
  clearTimeout(writing);
  writing = setTimeout(writeMenuQuery, 400);
}

/** Also called when the table comes back, because a plate may have been opened before the wait was over. */
export function writeMenuQuery(): void {
  if (window.location.pathname !== '/') return;
  const search = menuQueryString(read());
  if (search !== window.location.search) window.history.replaceState(window.history.state, '', `/${search}`);
}

export function useMenuQuery(): MenuQuery {
  return useSyncExternalStore(subscribe, read, () => EMPTY_QUERY);
}

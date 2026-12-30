import type { TrayLine } from '@/lib/tray';

export function line(change: Partial<TrayLine> = {}): TrayLine {
  return { id: 'a', slug: 'normal-pancake', count: 3, extra: false, ml: 0, syrup: '', qty: 1, ...change };
}

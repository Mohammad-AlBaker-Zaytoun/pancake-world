import { describe, expect, it, vi } from 'vitest';
import {
  addLine,
  describeLine,
  EMPTY_TRAY,
  insertLine,
  MAX_SYRUP_LENGTH,
  parseTray,
  plateCount,
  removeLine,
  serializeTray,
  setQty,
  updateLine,
  type Tray
} from '@/lib/tray';
import { createTrayStore, TRAY_KEY } from '@/lib/tray-store';
import { line } from './fixtures';

const six: Tray = ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => line({ id }));
const save = (...lines: unknown[]) => JSON.stringify({ version: 1, lines });

describe('tray', () => {
  it('holds six plates', () => {
    expect(six.slice(0, 5).concat(line({ id: 'f' }))).toHaveLength(6);
    expect(addLine(six, line({ id: 'g' }))).toBe(six);
  });
  it('puts a removed plate back in its place', () => {
    expect(insertLine(removeLine(six, 'c'), line({ id: 'c' }), 2)).toEqual(six);
  });
  it('does not add the same plate twice', () => {
    const tray = [line()];
    expect(addLine(tray, line())).toBe(tray);
  });
  it('keeps quantities between one and nine and removes at zero', () => {
    expect(setQty([line()], 'a', 12)[0].qty).toBe(9);
    expect(setQty([line()], 'a', 0)).toEqual([]);
    expect(plateCount([line({ qty: 4 }), line({ id: 'b', qty: 2 })])).toBe(6);
  });
  it('changes only the plate asked for', () => {
    const next = updateLine(six, 'b', { count: 5 });
    expect(next.map((l) => l.count)).toEqual([3, 5, 3, 3, 3, 3]);
    expect(six[1].count).toBe(3);
  });
  it('describes a plate', () => {
    expect(describeLine(line({ slug: 'berry-pile', extra: true, ml: 11.6 }))).toBe(
      '3 pancakes, more berries, 12 ml maple syrup'
    );
    expect(describeLine(line())).toBe('3 pancakes, no syrup');
  });
});

describe('saved tray', () => {
  it('comes back as it was', () => {
    const tray = [line({ ml: 12.5, syrup: 'abc', qty: 3 }), line({ id: 'b', count: 5, extra: true })];
    expect(parseTray(serializeTray(tray))).toEqual(tray);
  });
  it.each([null, '', '{', 'null', '[]', '7', '{"version":2,"lines":[]}', '{"version":1,"lines":{}}'])(
    'is empty when the saved text is %s',
    (saved) => expect(parseTray(saved)).toEqual([])
  );
  it.each([
    null,
    'text',
    { ...line(), slug: 'gone' },
    { ...line(), slug: 'toString' },
    { ...line(), count: 4 },
    { ...line(), count: '3' },
    { ...line(), extra: 1 },
    { ...line(), qty: 0 },
    { ...line(), qty: 1.5 },
    { ...line(), qty: 10 },
    { ...line(), id: '' }
  ])('drops a damaged plate and keeps the rest (%#)', (bad) => {
    expect(parseTray(save(bad, line({ id: 'b' })))).toEqual([line({ id: 'b' })]);
  });
  it.each([
    { ml: 5, syrup: 7 },
    { ml: 5, syrup: 'é' },
    { ml: 5, syrup: 'x'.repeat(MAX_SYRUP_LENGTH + 1) },
    { ml: -1, syrup: 'abc' },
    { ml: 61, syrup: 'abc' },
    { ml: null, syrup: 'abc' }
  ])('keeps a plate whose syrup is damaged, without the syrup (%#)', (bad) => {
    expect(parseTray(save({ ...line(), ...bad }))).toEqual([line()]);
  });
  it('drops repeated ids and anything past six plates', () => {
    expect(parseTray(save(line(), line()))).toHaveLength(1);
    expect(parseTray(save(...six, line({ id: 'g' })))).toHaveLength(6);
  });
});

describe('tray store', () => {
  function memory(limit = Infinity) {
    const data = new Map<string, string>();
    return {
      data,
      getItem: (key: string) => data.get(key) ?? null,
      setItem(key: string, value: string) {
        if (value.length > limit) throw new DOMException('full', 'QuotaExceededError');
        data.set(key, value);
      }
    };
  }

  it('saves, tells listeners and survives a reload', () => {
    const storage = memory();
    const store = createTrayStore({ storage: () => storage });
    const listener = vi.fn();
    const stop = store.subscribe(listener);
    store.update((tray) => addLine(tray, line()));
    stop();
    store.update((tray) => setQty(tray, 'a', 2));
    expect(listener).toHaveBeenCalledTimes(1);
    expect(createTrayStore({ storage: () => storage }).getSnapshot()).toEqual([line({ qty: 2 })]);
  });
  it('returns the same snapshot until something changes', () => {
    const store = createTrayStore({ storage: () => memory() });
    expect(store.getSnapshot()).toBe(store.getSnapshot());
    expect(store.getServerSnapshot()).toBe(EMPTY_TRAY);
  });
  it('gives up the syrup first when storage is full', () => {
    const storage = memory(300);
    const store = createTrayStore({ storage: () => storage });
    store.update((tray) => addLine(tray, line({ ml: 9, syrup: 'x'.repeat(500) })));
    expect(store.saveState()).toBe('plates');
    expect(store.getSnapshot()[0].ml).toBe(9);
    expect(parseTray(storage.data.get(TRAY_KEY)!)).toEqual([line()]);
  });
  it('still works when the browser blocks storage', () => {
    const store = createTrayStore({
      storage: () => {
        throw new DOMException('blocked', 'SecurityError');
      }
    });
    expect(store.getSnapshot()).toEqual([]);
    store.update((tray) => addLine(tray, line()));
    expect(store.getSnapshot()).toEqual([line()]);
    expect(store.saveState()).toBe('none');
  });
  it('follows another tab', () => {
    let otherTab: (saved: string | null) => void = () => {};
    const stopped = vi.fn();
    const store = createTrayStore({
      storage: () => memory(),
      onOtherTab(changed) {
        otherTab = changed;
        return stopped;
      }
    });
    const stop = store.subscribe(() => {});
    otherTab(save(line({ qty: 5 })));
    expect(store.getSnapshot()[0].qty).toBe(5);
    otherTab(null);
    expect(store.getSnapshot()).toEqual([]);
    stop();
    expect(stopped).toHaveBeenCalledOnce();
  });
});

import { EMPTY_TRAY, parseTray, serializeTray, type Tray } from './tray';

export const TRAY_KEY = 'pancake-paradise.tray';

/**
 * full: everything is kept. plates: there was no room for the syrup, only the plates are kept.
 * none: the browser refuses to save, so the tray lasts until the page is closed.
 */
export type SaveState = 'full' | 'plates' | 'none';

export interface TrayStore {
  getSnapshot(): Tray;
  getServerSnapshot(): Tray;
  subscribe(listener: () => void): () => void;
  update(change: (tray: Tray) => Tray): void;
  saveState(): SaveState;
}

type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem'>;

export interface TrayStoreOptions {
  /** Called when needed, because merely touching localStorage can throw. */
  storage: () => Storage;
  /** Tells the store that another tab saved the tray. Returns a function that stops listening. */
  onOtherTab?: (changed: (saved: string | null) => void) => () => void;
}

export function createTrayStore({ storage, onOtherTab }: TrayStoreOptions): TrayStore {
  const listeners = new Set<() => void>();
  let tray: Tray | null = null;
  let saved: SaveState = 'full';
  let stopListening: (() => void) | undefined;

  function read(): Tray {
    try {
      return parseTray(storage().getItem(TRAY_KEY));
    } catch {
      saved = 'none';
      return EMPTY_TRAY;
    }
  }

  function trySave(value: Tray): boolean {
    try {
      storage().setItem(TRAY_KEY, serializeTray(value));
      return true;
    } catch {
      return false;
    }
  }

  function save(value: Tray): SaveState {
    if (trySave(value)) return 'full';
    return trySave(value.map((line) => ({ ...line, ml: 0, syrup: '' }))) ? 'plates' : 'none';
  }

  function set(next: Tray): void {
    tray = next;
    for (const listener of listeners) listener();
  }

  const getSnapshot = (): Tray => (tray ??= read());

  return {
    getSnapshot,
    getServerSnapshot: () => EMPTY_TRAY,
    saveState: () => saved,
    subscribe(listener) {
      if (!listeners.size) stopListening = onOtherTab?.((value) => set(parseTray(value)));
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (!listeners.size) stopListening?.();
      };
    },
    update(change) {
      const current = getSnapshot();
      const next = change(current);
      if (next === current) return;
      saved = save(next);
      set(next);
    }
  };
}

/** The visitor's tray, kept in this browser and shared by its tabs. */
export const trayStore = createTrayStore({
  storage: () => window.localStorage,
  onOtherTab(changed) {
    const listen = (event: StorageEvent) => {
      // A null key means the whole storage was cleared.
      if (event.key === TRAY_KEY || event.key === null) changed(event.newValue);
    };
    window.addEventListener('storage', listen);
    return () => window.removeEventListener('storage', listen);
  }
});

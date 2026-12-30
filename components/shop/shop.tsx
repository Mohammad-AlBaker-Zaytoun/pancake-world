'use client';

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { DEFAULT_COUNT, DISHES, getDish, type DishSlug, type PancakeCount } from '@/lib/menu';
import { formatMoney, totalCents } from '@/lib/price';
import { searchMenu } from '@/lib/search';
import { SITE_NAME } from '@/lib/site';
import { addLine, isFull, MAX_SYRUP_ML, plateCount, removeLine, updateLine, type TrayLine } from '@/lib/tray';
import { trayStore } from '@/lib/tray-store';
import type { Mode } from '@/table/breakfast-table';
import { go, goBack, goInstead, plateAddress, useAddress, type View } from '../address';
import { useMenuQuery, writeMenuQuery } from '../menu-query';
import { AboutSlip } from './about-slip';
import { InPageLink } from './in-page-link';
import { MenuCard } from './menu-card';
import { PlateSlip } from './plate-slip';
import { Toast, useToast } from './toast';
import { TraySlip } from './tray-slip';
import { useTable } from './use-table';

const TRAY_IS_FULL = 'The tray holds six plates. Order these first, or take one off.';
/** randomUUID is missing on a page without https, such as a preview opened from a phone at home. */
const newId = () =>
  crypto.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
const TITLES = { about: 'About the shop', tray: 'Your tray' } as const;

const portrait = () => window.matchMedia('(orientation: portrait)');
const onTurn = (listener: () => void) => {
  const query = portrait();
  query.addEventListener('change', listener);
  return () => query.removeEventListener('change', listener);
};
const isTall = () => portrait().matches;
const notYet = () => false;

function titleOf(view: View): string {
  if (view.kind === 'table') return `${SITE_NAME}, a hand-drawn breakfast table`;
  return `${view.kind === 'plate' ? getDish(view.slug).name : TITLES[view.kind]} | ${SITE_NAME}`;
}

/** The whole shop: the drawn table, and on top of it the real links, forms and buttons. */
export function Shop({ children }: { children: ReactNode }) {
  const { view, line: lineId } = useAddress();
  const query = useMenuQuery();
  const tray = useSyncExternalStore(trayStore.subscribe, trayStore.getSnapshot, trayStore.getServerSnapshot);
  const tall = useSyncExternalStore(onTurn, isTall, notYet);
  const { message, toast } = useToast();
  const [menuOpen, setMenuOpen] = useState(false);
  const [carrying, setCarrying] = useState(false);
  const [ready, setReady] = useState(false);
  const [ml, setMl] = useState(0);
  const [poured, setPoured] = useState(false);

  const stage = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const jug = useRef<HTMLButtonElement>(null);
  const hint = useRef<HTMLParagraphElement>(null);
  const table = useTable(
    { stage, canvas, jug, hint },
    {
      opened: open,
      dropped: drop,
      tappedAway: close,
      carrying: setCarrying,
      poured: onPoured,
      ready: () => setReady(true)
    }
  );

  const found = useMemo(() => searchMenu(query), [query]);
  const editing = view.kind === 'plate' ? (tray.find((line) => line.id === lineId) ?? null) : null;
  const mode: Mode =
    view.kind === 'about' ? 'note' : view.kind !== 'table' ? view.kind : menuOpen && tall ? 'menu' : 'table';

  useEffect(() => {
    // an open plate reports itself, see PlateSlip
    if (mode !== 'plate') table?.setMode(mode);
  }, [table, mode]);
  useEffect(() => table?.setTray(tray), [table, tray]);
  useEffect(() => {
    table?.cover(new Set(DISHES.map((dish) => dish.slug).filter((slug) => !found.includes(slug))));
  }, [table, found]);

  // Focus goes back to where you came from, and the title follows the address.
  const before = useRef(view);
  const focusTray = useRef(false);
  const viewKey = view.kind === 'plate' ? view.slug : view.kind;
  useEffect(() => {
    document.title = titleOf(view);
    const last = before.current;
    before.current = view;
    if (view.kind !== 'table' || last.kind === 'table') return;
    writeMenuQuery();
    const from = focusTray.current || last.kind === 'tray' ? '.tray-button' : null;
    const target =
      from ??
      (last.kind === 'plate' ? `[data-plate="${last.slug}"]` : '.about-link, .card-link, .menu-button');
    focusTray.current = false;
    for (const element of stage.current?.querySelectorAll<HTMLElement>(target) ?? []) {
      element.focus({ preventScroll: true });
      if (document.activeElement === element) break;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `view` is a new object on every render, its key is not
  }, [viewKey]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || mode === 'table') return;
      e.preventDefault();
      if (mode === 'menu') setMenuOpen(false);
      else goBack();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mode]);

  function open(slug: DishSlug) {
    setMenuOpen(false);
    go(plateAddress(slug));
  }

  function openAbout() {
    setMenuOpen(false);
    go('/about');
  }

  function openTray() {
    toast('');
    go('/tray');
  }

  function openMenu() {
    setMenuOpen(true);
    requestAnimationFrame(() => stage.current?.querySelector<HTMLElement>('.close-menu')?.focus());
  }

  function closeMenu() {
    setMenuOpen(false);
    requestAnimationFrame(() => stage.current?.querySelector<HTMLElement>('.menu-button')?.focus());
  }

  function close() {
    if (mode === 'menu') closeMenu();
    // a tap next to the plate is usually a missed grab for the jug, so it does not put the plate back
    else if (mode === 'tray' || mode === 'note') goBack();
  }

  function onPoured(amount: number) {
    setMl(amount);
    if (amount > 0) setPoured(true);
    if (amount >= MAX_SYRUP_ML && ml < MAX_SYRUP_ML && !editing) toast('That is the whole jug.');
  }

  function put(line: TrayLine) {
    trayStore.update((now) => addLine(now, line));
    const { name } = getDish(line.slug);
    const kept = trayStore.saveState();
    const note = kept === 'none' ? ' This browser does not save it, so it is gone after a reload.' : '';
    toast(`${name} is on the tray.${note}`, {
      label: 'Take it off',
      run: () => {
        trayStore.update((now) => removeLine(now, line.id));
        toast(`${name} is off the tray.`);
      }
    });
  }

  function finish(slug: DishSlug, count: PancakeCount, extra: boolean) {
    if (!table) return;
    if (editing) {
      const syrup = table.finishPlate(editing.id);
      trayStore.update((now) => updateLine(now, editing.id, { count, extra, ...syrup }));
    } else if (isFull(tray)) {
      toast(TRAY_IS_FULL);
      return;
    } else {
      const id = newId();
      put({ id, slug, count, extra, qty: 1, ...table.finishPlate(id) });
      focusTray.current = true;
    }
    goBack();
  }

  function drop(slug: DishSlug, from: { x: number; y: number; r: number }) {
    if (isFull(tray)) {
      toast(TRAY_IS_FULL);
      return;
    }
    const id = newId();
    table?.expectDropped(id, slug, from);
    put({ id, slug, count: DEFAULT_COUNT, extra: false, ml: 0, syrup: '', qty: 1 });
  }

  function next(slug: DishSlug) {
    const order = found.length ? found : searchMenu({ text: '', taste: null, sort: 'menu' });
    goInstead(plateAddress(order[(order.indexOf(slug) + 1) % order.length]));
  }

  const plates = plateCount(tray);
  const trayNote = plates
    ? `${plates} ${plates > 1 ? 'plates' : 'plate'}, ${formatMoney(totalCents(tray))}`
    : 'The tray is empty';
  // The slip that a page opens with does not grab the focus; every later one does.
  const [firstView] = useState(viewKey);
  const [moved, setMoved] = useState(false);
  if (!moved && viewKey !== firstView) setMoved(true);

  return (
    <main className="stage" data-mode={mode} data-ready={ready} ref={stage}>
      <div className="first-look" aria-hidden="true">
        <div className="first-table" />
      </div>
      <canvas className="table" ref={canvas} aria-hidden="true" />

      {view.kind === 'table' && <h1 className="vh">{SITE_NAME}</h1>}
      <svg className="steam" viewBox="0 0 60 90" aria-hidden="true">
        <path d="M18 84c-14-18 12-26 0-44s10-22 4-34" />
        <path d="M40 86c-12-16 12-28 0-44s8-20 3-30" />
      </svg>
      <div className="sign">
        <p className="mark" aria-hidden="true">
          Pancake
          <br />
          Paradise
        </p>
        <p className="concept">
          Tap a plate, pour the syrup.
          <br />
          Demo shop, made-up prices.
        </p>
      </div>

      <nav className="plates" aria-label="Plates on the table">
        {DISHES.map(({ slug, name, cents }) => (
          <InPageLink
            key={slug}
            href={plateAddress(slug)}
            data-plate={slug}
            className={found.includes(slug) ? undefined : 'covered'}
            act={() => open(slug)}
            onFocus={(e) => e.currentTarget.matches(':focus-visible') && table?.show(slug)}
          >
            <span className="label">
              {name} <b>{formatMoney(cents)}</b>
            </span>
          </InPageLink>
        ))}
      </nav>
      <InPageLink className="card-link" href="/about" act={openAbout}>
        <span>About the shop</span>
      </InPageLink>

      <MenuCard query={query} found={found} onOpen={open} onAbout={openAbout} onClose={closeMenu} />

      {view.kind === 'plate' && (
        // eslint-disable-next-line @next/next/no-img-element -- a small ready-made picture, shown until the table is drawn
        <img
          className="first-plate"
          src={`/table/${view.slug}.webp`}
          alt={`${getDish(view.slug).name}, drawn from above`}
          width={640}
          height={640}
        />
      )}
      <button type="button" className="jug" ref={jug} aria-describedby="jug-help">
        <span className="vh">{view.kind === 'plate' ? getDish(view.slug).syrup : 'Syrup'} jug</span>
      </button>
      <p id="jug-help" className="vh">
        Drag it over the plate to pour. With the keyboard, move it with the arrow keys and hold Space to pour.
      </p>
      <p className={mode === 'plate' && !poured ? 'hint on' : 'hint'} ref={hint} aria-hidden="true">
        Drag me over the plate
      </p>

      {view.kind === 'plate' && (
        <PlateSlip
          key={`${view.slug} ${editing?.id ?? ''}`}
          slug={view.slug}
          table={table}
          line={editing}
          ml={ml}
          takeFocus={moved}
          onPut={(count, extra) => finish(view.slug, count, extra)}
          onNext={() => next(view.slug)}
          onClose={goBack}
        />
      )}
      {view.kind === 'about' && <AboutSlip takeFocus={moved} onClose={goBack} />}
      {view.kind === 'tray' && (
        <TraySlip
          tray={tray}
          table={table}
          takeFocus={moved}
          toast={toast}
          onChange={(line) => go(plateAddress(line.slug), line.id)}
          onClose={goBack}
        />
      )}

      <button type="button" className="menu-button tag sheet-only" onClick={openMenu}>
        {found.length < DISHES.length ? `Menu (${found.length} of ${DISHES.length})` : 'Menu'}
      </button>
      <InPageLink className="tray-button" href="/tray" data-full={plates > 0} act={openTray}>
        <span className="tag">{carrying ? 'Drop it here' : trayNote}</span>
      </InPageLink>
      <Toast message={message} toast={toast} />
      <noscript>
        <p className="no-script">
          Searching, pouring and ordering need JavaScript. The menu can be read without it.
        </p>
      </noscript>
      {children}
    </main>
  );
}

import { LOOKS } from '../art/looks';
import { Studio } from '../art/studio';
import { DISHES, type DishSlug, type PancakeCount } from '../lib/menu';
import type { Tray } from '../lib/tray';
import { Camera } from './camera';
import { Glide } from './glide';
import { Hands } from './hands';
import { listenToJug } from './jug-controls';
import { JugHand } from './jug-hand';
import { paint, plateOnScreen, type OpenPlate, type Scene } from './paint';
import { Pictures } from './pictures';
import {
  closeUp,
  screenFor,
  setScale,
  TABLE_SIZES,
  TRAY,
  trayAtHand,
  trayAtRest,
  type Circle,
  type Place,
  type Screen
} from './screen';
import { FULL_JUG, Syrup } from './syrup';
import { decodeSyrup, encodeSyrup } from './syrup-code';
import { SyrupPainter } from './syrup-paint';
import { stack, TrayPlates } from './tray-plates';

/** What is in front of you. `menu` and `note` are the menu sheet of a tall screen and the shop's card. */
export type Mode = 'table' | 'menu' | 'plate' | 'tray' | 'note';

export interface TableEvents {
  opened(slug: DishSlug): void;
  dropped(slug: DishSlug, from: Circle): void;
  tappedAway(): void;
  carrying(yes: boolean): void;
  poured(ml: number): void;
  ready(): void;
}

/** The parts of the page that lie on the drawing and move with it. */
export interface TableParts {
  stage: HTMLElement;
  canvas: HTMLCanvasElement;
  jug: HTMLElement;
  hint: HTMLElement;
  plateLink(slug: DishSlug): HTMLElement | null;
}

export interface Serving {
  slug: DishSlug;
  count: PancakeCount;
  extra: boolean;
  /** Syrup from the tray, when you change a plate that already stands on it. */
  poured?: { ml: number; syrup: string };
  fromTray: boolean;
}

const WASH: Record<Mode, number> = { table: 0, menu: 0.5, note: 0.7, plate: 0, tray: 0 };
const STEPS_PER_SECOND = 240;
const forEachDish = (start: number, speed: number) =>
  Object.fromEntries(DISHES.map(({ slug }) => [slug, new Glide(start, start, speed)])) as Record<
    DishSlug,
    Glide
  >;

/**
 * The drawn table: it owns the canvas, the camera, the jug and everything that moves. The page around it
 * says what is open and what is on the tray, and hears back when a hand on the canvas wants something.
 */
export class BreakfastTable implements Scene {
  screen: Screen;
  open: OpenPlate | null = null;
  restingTray: Place;
  readonly camera: Camera;
  readonly pictures: Pictures;
  readonly trayPlates: TrayPlates;
  readonly jug = new JugHand();
  readonly close = new Glide(0);
  readonly tray = new Glide(0);
  readonly light = new Glide(0, 0, 1.6);
  readonly leaving = new Glide(0, 0, 3.2);
  readonly lids = forEachDish(0, 9);
  readonly pops = forEachDish(1, 9);

  private readonly studio = new Studio();
  private readonly hands: Hands;
  private readonly g: CanvasRenderingContext2D;
  private readonly calm = matchMedia('(prefers-reduced-motion: reduce)');
  private readonly off = new AbortController();
  private readonly trayUp = new Glide(0, 0, 9);
  private mode: Mode = 'table';
  private syrupPainter: SyrupPainter | null = null;
  private latestTray: Tray = [];
  private count: PancakeCount = 3;
  private extra = false;
  private dpr = 1;
  private frame = 0;
  private last = 0;
  private reported = { ml: 0, at: 0 };
  private resizing?: ReturnType<typeof setTimeout>;
  private set = false;

  constructor(
    private readonly parts: TableParts,
    private readonly events: TableEvents
  ) {
    const g = parts.canvas.getContext('2d');
    if (!g) throw new Error('This browser gave no 2D canvas');
    this.g = g;
    this.screen = screenFor(innerWidth, innerHeight);
    this.restingTray = trayAtRest(this.screen);
    this.camera = new Camera(this.screen);
    this.pictures = new Pictures(this.studio, this.wake);
    this.trayPlates = new TrayPlates(this.pictures, this.wake);
    this.hands = new Hands(parts.canvas, {
      canReach: () => this.mode === 'table',
      plateAt: (x, y) => this.plateAt(x, y),
      plateCircle: (slug) => plateOnScreen(this.screen, this.camera, slug),
      overTray: (x, y) => this.overTray(x, y),
      screenHeight: () => this.screen.h,
      camera: this.camera,
      touched: this.wake,
      tappedAway: () => events.tappedAway(),
      opened: (slug) => events.opened(slug),
      dropped: (slug, from) => {
        this.pop(slug, 0.6);
        events.dropped(slug, { x: from.x, y: from.y, r: from.r });
      },
      putDown: (slug) => this.pop(slug, 0.94),
      carrying: (yes) => {
        this.trayUp.goal = yes ? 1 : 0;
        events.carrying(yes);
      }
    });
    const signal = this.off.signal;
    addEventListener('resize', this.resizeSoon, { signal });
    addEventListener(
      'wheel',
      (e) => {
        if (this.mode !== 'table' || e.ctrlKey) return;
        this.camera.moveBy(e.deltaX, e.deltaY);
        this.wake();
      },
      { signal, passive: true }
    );
    const jugPlace = () => closeUp(this.screen);
    listenToJug(parts.jug, this.jug, { place: jugPlace, touched: this.wake, signal });
    void this.layOut();
  }

  dispose(): void {
    cancelAnimationFrame(this.frame);
    clearTimeout(this.resizing);
    this.off.abort();
    this.hands.dispose();
    this.studio.close();
  }

  get carried(): Scene['carried'] {
    return this.hands.carried;
  }

  get pouringTime(): boolean {
    return this.mode === 'plate';
  }

  get wash(): number {
    return Math.max(this.open ? this.close.now : 0, this.tray.now, WASH[this.mode]);
  }

  // ---------- what the page tells the table ----------

  setMode(mode: Mode): void {
    this.mode = mode;
    this.close.goal = mode === 'plate' ? 1 : 0;
    this.tray.goal = mode === 'tray' ? 1 : 0;
    if (mode !== 'plate') this.jug.goHome();
    this.wake();
  }

  /** Pulls a plate close. `atOnce` skips the way there, for a page that opens with the plate. */
  openPlate(serving: Serving, atOnce = false): void {
    const { slug, count, extra, poured, fromTray } = serving;
    const look = LOOKS[slug];
    const syrup = new Syrup(look.id, count);
    const painter = new SyrupPainter(look.syrup);
    const height = poured?.syrup ? decodeSyrup(poured.syrup) : null;
    if (poured && height) {
      syrup.restore(height, poured.ml);
      painter.paint(syrup);
    }
    const inHand = this.carried?.slug === slug ? this.carried : null;
    const from = fromTray ? null : (inHand ?? plateOnScreen(this.screen, this.camera, slug));
    this.open = { slug, fromTray, from, syrup, syrupPicture: painter.canvas };
    this.syrupPainter = painter;
    this.count = count;
    this.extra = extra;
    this.reported = { ml: syrup.ml, at: 0 };
    this.jug.comeIn(closeUp(this.screen));
    this.setMode('plate');
    this.close.jump(atOnce || this.calm.matches ? 1 : 0);
    this.close.goal = 1;
    this.tray.jump(0);
    this.drawCloseUp();
    this.events.poured(syrup.ml);
  }

  setServing(count: PancakeCount, extra: boolean): void {
    if (!this.open || (count === this.count && extra === this.extra)) return;
    if (count !== this.count) this.open.syrup.setStack(count);
    this.count = count;
    this.extra = extra;
    this.drawCloseUp();
    this.wake();
  }

  pourByItself(): void {
    this.jug.pourByItself();
    this.wake();
  }

  clearSyrup(): void {
    this.open?.syrup.clear();
    this.syrupPainter?.clear();
    this.jug.goHome();
    this.report();
    this.wake();
  }

  /** Finishes the open plate and stamps its picture on the tray line it belongs to. */
  finishPlate(lineId: string): { ml: number; syrup: string } {
    const open = this.open;
    if (!open || !this.syrupPainter) return { ml: 0, syrup: '' };
    open.syrup.settle();
    this.syrupPainter.paint(open.syrup);
    const ml = Math.min(FULL_JUG, open.syrup.ml);
    const syrup = ml > 0 ? encodeSyrup(open.syrup.height) : '';
    const ready = this.pictures.closeUp?.slug === open.slug ? this.pictures.closeUp : null;
    const picture = ready ? stack(ready.base, open.syrupPicture, ready.top) : undefined;
    const { x, y, r } = closeUp(this.screen);
    const contents = { count: this.count, extra: this.extra, syrup };
    this.trayPlates.expect(lineId, open.slug, contents, picture, open.fromTray ? undefined : { x, y, r });
    if (!open.fromTray) this.pop(open.slug, 0.6);
    this.open = null;
    this.close.jump(0);
    return { ml, syrup };
  }

  /** A plate that went straight to the tray, without syrup. */
  expectDropped(lineId: string, slug: DishSlug, from: Circle): void {
    const whole = this.pictures.dishes.get(slug);
    const contents = { count: 3, extra: false, syrup: '' } as const;
    this.trayPlates.expect(lineId, slug, contents, whole && stack(whole, null, null), from);
  }

  setTray(tray: Tray): void {
    this.latestTray = tray;
    if (!this.leaving.goal) this.trayPlates.set(tray);
  }

  /** The tray goes to the kitchen with everything on it, or a new one is set. */
  sendTray(away: boolean): void {
    if (away) this.leaving.goal = 1;
    else if (this.leaving.goal) {
      this.leaving.jump(0);
      this.tray.jump(0);
      this.trayPlates.set(this.latestTray);
    }
    this.wake();
  }

  /** Draws a plate from the tray on the bill, now and whenever its picture changes. */
  showOnPaper(lineId: string, canvas: HTMLCanvasElement): () => void {
    return this.trayPlates.watch(lineId, canvas);
  }

  cover(slugs: ReadonlySet<DishSlug>): void {
    for (const { slug } of DISHES) this.lids[slug].goal = slugs.has(slug) ? 1 : 0;
    this.wake();
  }

  /** Moves the table so that a plate reached with the keyboard can be seen. */
  show(slug: DishSlug): void {
    const { x, y, r } = plateOnScreen(this.screen, this.camera, slug);
    this.camera.show(x + this.camera.x, y + this.camera.y, r + 40);
    this.wake();
  }

  // ---------- inside ----------

  private plateAt(x: number, y: number): DishSlug | null {
    const dish = DISHES.find(({ slug }) => {
      const plate = plateOnScreen(this.screen, this.camera, slug);
      return Math.hypot(x - plate.x, y - plate.y) < plate.r;
    });
    return dish?.slug ?? null;
  }

  private overTray(x: number, y: number): boolean {
    const tray = trayAtHand(this.screen);
    return Math.abs(x - tray.x) < (TRAY.w / 2) * tray.s + 30 && y > tray.y - (TRAY.h / 2) * tray.s - 40;
  }

  private pop(slug: DishSlug, from: number): void {
    this.pops[slug].jump(this.calm.matches ? 1 : from);
    this.pops[slug].goal = 1;
    this.wake();
  }

  private readonly resizeSoon = () => {
    clearTimeout(this.resizing);
    this.resizing = setTimeout(() => void this.layOut(), 120);
  };

  private async layOut(): Promise<void> {
    this.screen = screenFor(innerWidth, innerHeight);
    this.dpr = Math.min(2, devicePixelRatio || 1);
    setScale(document.documentElement, TABLE_SIZES);
    this.camera.resize(this.screen);
    if (this.open) {
      if (this.open.from) this.open.from = plateOnScreen(this.screen, this.camera, this.open.slug);
      this.jug.goHome();
      this.drawCloseUp();
    }
    const { canvas } = this.parts;
    canvas.width = this.screen.w * this.dpr;
    canvas.height = this.screen.h * this.dpr;
    this.wake();
    await this.pictures.setTable(this.screen, this.dpr);
    if (this.set || this.off.signal.aborted) return;
    this.set = true;
    this.light.goal = 1;
    this.wake();
    this.events.ready();
  }

  private drawCloseUp(): void {
    if (!this.open) return;
    const scale = (closeUp(this.screen).r / 200) * this.dpr;
    void this.pictures.setCloseUp(this.open.slug, this.count, this.extra, scale);
  }

  private readonly wake = () => {
    if (!this.frame && !this.off.signal.aborted) this.frame = requestAnimationFrame(this.tick);
  };

  private readonly tick = (now: number) => {
    this.frame = 0;
    const dt = Math.min(0.05, (now - this.last) / 1000 || 0.016);
    this.last = now;
    const still = this.calm.matches;
    let moving = this.trayPlates.tick(dt, still);
    const glides = [this.close, this.tray, this.light, this.leaving, this.trayUp];
    for (const glide of [...glides, ...Object.values(this.lids), ...Object.values(this.pops)]) {
      moving = glide.step(dt, still) || moving;
    }
    if (this.open && this.mode !== 'plate' && this.close.now === 0) this.open = null;
    moving = this.camera.tick(dt) || moving;
    if (this.open && this.mode === 'plate') moving = this.pourTick(dt, this.open, still) || moving;

    const rest = trayAtRest(this.screen);
    const up = this.trayUp.now;
    this.restingTray = { ...rest, y: rest.y + (trayAtHand(this.screen).y - rest.y) * up };
    if (this.set) paint(this.g, this.dpr, now, this);
    this.placeParts();
    if (moving) this.wake();
  };

  private pourTick(dt: number, { syrup }: OpenPlate, still: boolean): boolean {
    let moving = this.jug.tick(dt, closeUp(this.screen), syrup, still);
    if (syrup.running) {
      const steps = Math.max(1, Math.round(dt * STEPS_PER_SECOND));
      for (let i = 0; i < steps && syrup.running; i++) syrup.step();
      this.syrupPainter?.paint(syrup);
      moving = true;
    }
    if (syrup.ml !== this.reported.ml && (!this.jug.pouring || performance.now() - this.reported.at > 60)) {
      this.report();
    }
    return moving;
  }

  private report(): void {
    const ml = this.open?.syrup.ml ?? 0;
    this.reported = { ml, at: performance.now() };
    this.events.poured(ml);
  }

  /** Moves the labels, links and buttons to where the drawing has them now. */
  private placeParts(): void {
    const { stage, jug, hint, plateLink } = this.parts;
    const { screen, camera, restingTray: tray } = this;
    stage.style.setProperty('--cx', `${camera.x}px`);
    stage.style.setProperty('--cy', `${camera.y}px`);
    stage.style.setProperty('--tray-x', `${tray.x}px`);
    stage.style.setProperty('--tray-y', `${tray.y}px`);
    stage.style.setProperty('--tray-s', String(tray.s));

    const carried = this.carried;
    const trayLeft = tray.x - (TRAY.w / 2) * tray.s;
    const trayTop = tray.y - (TRAY.h / 2) * tray.s;
    for (const { slug } of DISHES) {
      const plate = plateOnScreen(screen, camera, slug);
      const labelY = plate.y + plate.r * 0.97;
      const underTray = plate.x + plate.r * 0.7 > trayLeft && labelY + 12 > trayTop - 30;
      const underPlate =
        carried !== null && Math.hypot(plate.x - carried.x, labelY - carried.y) < carried.r + 90;
      plateLink(slug)?.classList.toggle('no-label', underTray || underPlate || carried?.slug === slug);
    }
    if (this.mode !== 'plate') return;
    const unit = closeUp(screen).r / 200;
    const half = (78 + 40 * this.jug.tilt) * unit;
    jug.style.width = jug.style.height = `${half * 2}px`;
    jug.style.transform = `translate(${this.jug.x - half}px, ${this.jug.y - half}px)`;
    const above = screen.tall || this.jug.y + half + 74 > screen.h;
    const hintX = Math.min(screen.w - (screen.tall ? 184 : 624), this.jug.x - 90); // beside the slip
    hint.style.transform = `translate(${hintX}px, ${this.jug.y + (above ? -half - 62 : half + 8)}px)`;
  }
}

import type { DishSlug } from '../lib/menu';
import type { Circle } from './screen';

const PULL = 60; // pixels towards you that count as pulling a plate close
const LONG_PRESS = 260;

export interface HandTargets {
  /** False while something else is in front of the table. */
  canReach(): boolean;
  plateAt(x: number, y: number): DishSlug | null;
  plateCircle(slug: DishSlug): Circle;
  overTray(x: number, y: number): boolean;
  screenHeight(): number;
  camera: { x: number; y: number; moveTo(x: number, y: number): void; slide(vx: number, vy: number): void };
  touched(): void;
  tappedAway(): void;
  opened(slug: DishSlug): void;
  dropped(slug: DishSlug, from: Circle): void;
  putDown(slug: DishSlug): void;
  carrying(yes: boolean): void;
}

interface Grip {
  pointer: number;
  slug: DishSlug | null;
  startX: number;
  startY: number;
  cameraX: number;
  cameraY: number;
  moved: boolean;
  panning: boolean;
  /** The plate in your hand, once it is lifted. */
  plate: (Circle & { offX: number; offY: number }) | null;
  lastX: number;
  lastY: number;
  lastTime: number;
  vx: number;
  vy: number;
}

/**
 * Hands on the table. A tap or a pull towards you opens a plate, a plate can be carried to the tray,
 * and everything else pushes the table. With a finger a plate is lifted by a long press, because a
 * quick drag has to move the table.
 */
export class Hands {
  private grip: Grip | null = null;
  private longPress?: ReturnType<typeof setTimeout>;
  private readonly off = new AbortController();

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly on: HandTargets
  ) {
    const signal = this.off.signal;
    canvas.addEventListener('pointerdown', (e) => this.down(e), { signal });
    canvas.addEventListener('pointermove', (e) => this.move(e), { signal });
    canvas.addEventListener('pointerup', (e) => this.up(e), { signal });
    canvas.addEventListener('pointercancel', (e) => this.up(e), { signal });
    // Otherwise a plate thrown at the tray counts as a fling, and the browser swallows the next tap.
    canvas.addEventListener('touchmove', (e) => e.preventDefault(), { signal, passive: false });
  }

  get carried(): (Circle & { slug: DishSlug }) | null {
    const grip = this.grip;
    return grip?.plate && grip.slug ? { slug: grip.slug, ...grip.plate } : null;
  }

  dispose(): void {
    clearTimeout(this.longPress);
    this.off.abort();
  }

  private down(e: PointerEvent): void {
    if (!this.on.canReach()) {
      this.on.tappedAway();
      return;
    }
    if (e.button || this.grip) return;
    this.canvas.setPointerCapture(e.pointerId);
    const slug = this.on.plateAt(e.clientX, e.clientY);
    this.grip = {
      pointer: e.pointerId,
      slug,
      startX: e.clientX,
      startY: e.clientY,
      cameraX: this.on.camera.x,
      cameraY: this.on.camera.y,
      moved: false,
      panning: !slug,
      plate: null,
      lastX: e.clientX,
      lastY: e.clientY,
      lastTime: e.timeStamp,
      vx: 0,
      vy: 0
    };
    this.on.camera.slide(0, 0);
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    if (slug && e.pointerType !== 'mouse') {
      this.longPress = setTimeout(() => {
        if (!this.grip || this.grip.moved) return;
        this.lift(this.grip, slug);
        navigator.vibrate?.(12);
      }, LONG_PRESS);
    }
  }

  private lift(grip: Grip, slug: DishSlug): void {
    const plate = this.on.plateCircle(slug);
    grip.plate = { ...plate, offX: plate.x - grip.startX, offY: plate.y - grip.startY };
    this.canvas.classList.add('drag');
    this.on.carrying(true);
    this.on.touched();
  }

  private move(e: PointerEvent): void {
    const grip = this.grip;
    if (!grip) {
      const over = this.on.canReach() && this.on.plateAt(e.clientX, e.clientY) !== null;
      this.canvas.classList.toggle('over', over);
      return;
    }
    if (e.pointerId !== grip.pointer) return;
    const dx = e.clientX - grip.startX;
    const dy = e.clientY - grip.startY;
    if (!grip.moved && Math.hypot(dx, dy) > 7) {
      grip.moved = true;
      clearTimeout(this.longPress);
      if (!grip.plate) {
        if (grip.slug && e.pointerType === 'mouse') this.lift(grip, grip.slug);
        else grip.panning = true;
      }
    }
    if (grip.plate && grip.slug) {
      const closer = Math.max(0, Math.min(0.35, dy / this.on.screenHeight()));
      grip.plate.x = e.clientX + grip.plate.offX;
      grip.plate.y = e.clientY + grip.plate.offY;
      grip.plate.r = this.on.plateCircle(grip.slug).r * (1.05 + closer);
    } else if (grip.panning && grip.moved) {
      this.canvas.classList.add('drag');
      this.on.camera.moveTo(grip.cameraX - dx, grip.cameraY - dy);
      const frames = Math.max(1, e.timeStamp - grip.lastTime) / 16;
      grip.vx = (grip.lastX - e.clientX) / frames;
      grip.vy = (grip.lastY - e.clientY) / frames;
      grip.lastX = e.clientX;
      grip.lastY = e.clientY;
      grip.lastTime = e.timeStamp;
    }
    this.on.touched();
  }

  private up(e: PointerEvent): void {
    const grip = this.grip;
    if (!grip || e.pointerId !== grip.pointer) return;
    clearTimeout(this.longPress);
    this.canvas.classList.remove('drag');
    const { slug, plate, moved } = grip;
    if (slug && e.type === 'pointerup') {
      const pulled = plate !== null && e.clientY - grip.startY > PULL;
      if (plate && moved && this.on.overTray(e.clientX, e.clientY)) this.on.dropped(slug, plate);
      else if (!moved || pulled) this.on.opened(slug);
      else if (plate) this.on.putDown(slug);
    }
    if (grip.panning && e.timeStamp - grip.lastTime < 60) this.on.camera.slide(grip.vx, grip.vy);
    this.grip = null;
    if (plate) this.on.carrying(false);
    this.on.touched();
  }
}

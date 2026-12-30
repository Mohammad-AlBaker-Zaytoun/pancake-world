import { spout } from '../art/jug';
import { TAU } from '../art/random';
import { TILTS } from './pictures';
import type { closeUp } from './screen';
import { FULL_JUG, type Syrup } from './syrup';

type CloseUp = ReturnType<typeof closeUp>;

const BY_HAND = 12; // ml per second
const BY_ITSELF = 9;
const KEY_STEP = 16;

/** The syrup jug: who holds it, where it is, how far it is tipped, and where the syrup lands. */
export class JugHand {
  x = 0;
  y = 0;
  tilt = 0;
  pouring = false;
  /** Where the syrup lands, in plate units. */
  landing = { x: 0, y: 0 };

  private holding = false;
  private keyDown = false;
  private atHome = true;
  /** Progress of "Pour it for me", 0 when it is not pouring. */
  private byItself = 0;

  get resting(): boolean {
    return this.atHome;
  }

  /** Which of the drawn positions to show. */
  get position(): number {
    return Math.round(this.tilt * TILTS);
  }

  comeIn(place: CloseUp): void {
    this.letGo();
    this.byItself = 0;
    this.tilt = 0;
    this.x = place.jugX + 260;
    this.y = place.jugY;
  }

  hold(): void {
    this.holding = true;
    this.atHome = false;
    this.byItself = 0;
  }

  moveTo(x: number, y: number): void {
    if (!this.holding) return;
    this.x = x;
    this.y = y;
  }

  letGo(): void {
    this.holding = this.keyDown = false;
    if (!this.byItself) this.atHome = true;
  }

  goHome(): void {
    this.byItself = 0;
    this.letGo();
  }

  pourByItself(): void {
    this.byItself = 0.001;
    this.atHome = false;
  }

  nudge(dx: number, dy: number, place: CloseUp): void {
    this.liftByKey(place);
    const { x, y, r } = place;
    this.x = Math.max(x - r, Math.min(x + r * 1.4, this.x + dx * KEY_STEP));
    this.y = Math.max(y - r, Math.min(y + r, this.y + dy * KEY_STEP));
  }

  tipByKey(down: boolean, place: CloseUp): void {
    if (down) this.liftByKey(place);
    this.keyDown = down;
  }

  private liftByKey(place: CloseUp): void {
    this.byItself = 0;
    if (!this.atHome) return;
    this.atHome = false;
    this.x = place.x + place.r * 0.75;
    this.y = place.y;
  }

  /** One frame. Returns whether anything moved. */
  tick(dt: number, place: CloseUp, syrup: Syrup, still: boolean): boolean {
    let moved = false;
    const unit = place.r / 200;
    if (this.byItself) {
      this.followSpiral(dt, place, unit, syrup);
      moved = true;
    } else if (this.atHome) {
      const k = still ? 1 : 1 - Math.exp(-dt * 9);
      const dx = place.jugX - this.x;
      const dy = place.jugY - this.y;
      if (Math.hypot(dx, dy) > 0.4) {
        this.x += dx * k;
        this.y += dy * k;
        moved = true;
      }
    }

    const [spoutX, spoutY] = spout(this.position / TILTS);
    this.landing = {
      x: (this.x - place.x) / unit + spoutX - 24,
      y: (this.y - place.y) / unit + spoutY + 34
    };
    const overPlate = Math.hypot(this.landing.x, this.landing.y) < 180;
    const held = this.holding || this.keyDown || this.byItself > 0;
    const goal = overPlate && held && syrup.ml < FULL_JUG ? 1 : 0;
    if (Math.abs(this.tilt - goal) > 0.005) {
      this.tilt += (goal - this.tilt) * (1 - Math.exp(-dt * 13));
      moved = true;
    } else this.tilt = goal;

    this.pouring = goal === 1 && this.tilt > 0.72;
    if (this.pouring) syrup.pour(this.landing.x, this.landing.y, dt * (this.byItself ? BY_ITSELF : BY_HAND));
    return moved || this.pouring;
  }

  private followSpiral(dt: number, place: CloseUp, unit: number, syrup: Syrup): void {
    this.byItself += dt / 2.2;
    if (this.byItself >= 1 || syrup.ml >= FULL_JUG) {
      this.goHome();
      return;
    }
    const angle = (this.byItself * 11) % TAU;
    const r = (12 + this.byItself * 74) * unit;
    const k = 1 - Math.exp(-dt * 12);
    this.x += (place.x + Math.cos(angle) * r + 116 * unit - this.x) * k;
    this.y += (place.y + Math.sin(angle) * r - 26 * unit - this.y) * k;
  }
}

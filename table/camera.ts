import type { Screen } from './screen';

/** Which part of the table you look at. You can push the table with a finger, the mouse or the wheel. */
export class Camera {
  x = 0;
  y = 0;
  private vx = 0;
  private vy = 0;

  constructor(private screen: Screen) {}

  resize(screen: Screen): void {
    this.screen = screen;
    this.moveTo(this.x, this.y);
  }

  moveTo(x: number, y: number): void {
    const { w, h, s, layout } = this.screen;
    this.x = Math.min(Math.max(0, layout.w * s - w), Math.max(0, x));
    this.y = Math.min(Math.max(0, layout.h * s - h), Math.max(0, y));
  }

  moveBy(dx: number, dy: number): void {
    this.moveTo(this.x + dx, this.y + dy);
  }

  /** Lets the table slide on after a push. The speed is in pixels per frame of 16 ms. */
  slide(vx: number, vy: number): void {
    this.vx = vx;
    this.vy = vy;
  }

  tick(dt: number): boolean {
    if (Math.abs(this.vx) + Math.abs(this.vy) <= 0.2) return false;
    const frames = dt * 60;
    this.moveBy(this.vx * frames, this.vy * frames);
    const fade = Math.pow(0.93, frames);
    this.vx *= fade;
    this.vy *= fade;
    return true;
  }

  /** Brings a circle on the table fully into view. */
  show(x: number, y: number, r: number): void {
    const { w, h } = this.screen;
    if (y - r < this.y) this.moveTo(this.x, y - r);
    else if (y + r > this.y + h) this.moveTo(this.x, y + r - h);
    if (x - r < this.x) this.moveTo(x - r, this.y);
    else if (x + r > this.x + w) this.moveTo(x + r - w, this.y);
  }
}

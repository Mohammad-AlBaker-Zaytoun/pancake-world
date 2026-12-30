/** A number that slides to its goal and slows down on the way. */
export class Glide {
  goal: number;

  constructor(
    public now: number,
    goal = now,
    private readonly speed = 7
  ) {
    this.goal = goal;
  }

  /** Returns true while it is still moving. With `still` it jumps, for people who asked for less motion. */
  step(dt: number, still: boolean): boolean {
    if (this.now === this.goal) return false;
    this.now = still ? this.goal : this.goal + (this.now - this.goal) * Math.exp(-dt * this.speed);
    if (Math.abs(this.now - this.goal) < 0.002) this.now = this.goal;
    return true;
  }

  jump(to: number): void {
    this.now = this.goal = to;
  }
}

export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

import { HALF } from '../art/jobs';
import { LOOKS } from '../art/looks';
import type { Picture } from '../art/studio';
import type { DishSlug } from '../lib/menu';
import type { Tray, TrayLine } from '../lib/tray';
import { Glide } from './glide';
import type { Pictures } from './pictures';
import type { Circle } from './screen';
import { REACH, Syrup } from './syrup';
import { decodeSyrup } from './syrup-code';
import { SyrupPainter } from './syrup-paint';

const SIZE = 420;

type Contents = Pick<TrayLine, 'count' | 'extra' | 'syrup'>;

export interface TrayPlate {
  id: string;
  slug: DishSlug;
  qty: number;
  /** The finished plate, syrup included, once it is drawn. */
  picture?: Picture;
  /** 0 in your hand, 1 in its place on the tray. */
  arrival: Glide;
  from?: Circle;
}

interface Kept extends TrayPlate {
  contents: Contents;
  drawing?: boolean;
}

const same = (a: Contents, b: Contents) => a.count === b.count && a.extra === b.extra && a.syrup === b.syrup;

/** Lays the plate, the syrup and the toppings on each other in one small picture. */
export function stack(
  base: Picture,
  syrup: HTMLCanvasElement | null,
  top: Picture | null
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const g = canvas.getContext('2d');
  if (!g) return canvas;
  g.drawImage(base, 0, 0, SIZE, SIZE);
  const edge = (SIZE / 2) * (1 - REACH / HALF.dish);
  if (syrup) g.drawImage(syrup, edge, edge, SIZE - 2 * edge, SIZE - 2 * edge);
  if (top) g.drawImage(top, 0, 0, SIZE, SIZE);
  return canvas;
}

/** The plates that stand on the tray, kept in step with the saved tray. */
export class TrayPlates {
  list: TrayPlate[] = [];
  private readonly kept = new Map<string, Kept>();
  private readonly watchers = new Map<HTMLCanvasElement, string>();

  constructor(
    private readonly pictures: Pictures,
    private readonly changed: () => void
  ) {}

  /** A plate you just finished: its picture is known, and it flies to the tray from where you held it. */
  expect(id: string, slug: DishSlug, contents: Contents, picture?: Picture, from?: Circle): void {
    const arrival = new Glide(from ? 0 : 1, 1, 6);
    this.kept.set(id, { id, slug, qty: 1, picture, arrival, from, contents });
  }

  set(tray: Tray): void {
    this.list = tray.map((line) => {
      let plate = this.kept.get(line.id);
      if (!plate || !same(plate.contents, line) || (!plate.picture && !plate.drawing)) {
        const { count, extra, syrup } = line;
        plate = {
          id: line.id,
          slug: line.slug,
          qty: line.qty,
          arrival: plate?.arrival ?? new Glide(1),
          from: plate?.from,
          contents: { count, extra, syrup },
          drawing: true
        };
        this.kept.set(line.id, plate);
        void this.draw(plate, line);
      }
      plate.qty = line.qty;
      return plate;
    });
    this.changed();
  }

  /** Keeps a small canvas on the page up to date with a plate. Returns a function that stops it. */
  watch(id: string, canvas: HTMLCanvasElement): () => void {
    this.watchers.set(canvas, id);
    this.copy(canvas, id);
    return () => this.watchers.delete(canvas);
  }

  tick(dt: number, still: boolean): boolean {
    let moved = false;
    for (const plate of this.list) moved = plate.arrival.step(dt, still) || moved;
    return moved;
  }

  private async draw(plate: Kept, line: TrayLine): Promise<void> {
    const [base, top] = await this.pictures.drawPlate(
      line.slug,
      line.count,
      line.extra,
      SIZE / (2 * HALF.dish)
    );
    const height = line.syrup ? decodeSyrup(line.syrup) : null;
    let syrupPicture: HTMLCanvasElement | null = null;
    if (height) {
      const syrup = new Syrup(LOOKS[line.slug].id, line.count);
      syrup.restore(height, line.ml);
      const painter = new SyrupPainter(LOOKS[line.slug].syrup);
      painter.paint(syrup);
      syrupPicture = painter.canvas;
    }
    plate.picture = stack(base, syrupPicture, top);
    for (const [canvas, id] of this.watchers) if (id === plate.id) this.copy(canvas, id);
    this.changed();
  }

  private copy(canvas: HTMLCanvasElement, id: string): void {
    const picture = this.kept.get(id)?.picture;
    const g = canvas.getContext('2d');
    if (!picture || !g) return;
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.drawImage(picture, 0, 0, canvas.width, canvas.height);
  }
}

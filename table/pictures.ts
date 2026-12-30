import type { Stack } from '../art/discs';
import type { Job } from '../art/jobs';
import type { Picture, Studio } from '../art/studio';
import { DISHES, type DishSlug } from '../lib/menu';
import { trayAtHand, trayInFront, type Screen } from './screen';
import { FULL_JUG } from './syrup';

/** The jug is drawn in nine positions, from standing (0) to pouring (8), and seven fillings. */
export const TILTS = 8;
const FILLINGS = 6;
/** Pictures sharper than this only cost memory. */
const SHARPEST_TABLE = 2;
const SHARPEST_JUG = 3;

export interface CloseUpPicture {
  slug: DishSlug;
  base: Picture;
  top: Picture;
}

export const fillingOf = (ml: number) => Math.ceil((1 - ml / FULL_JUG) * FILLINGS - 0.01);

/** Every picture the table needs, and when to ask for a new one. An old picture stays until the new one is dry. */
export class Pictures {
  table?: Picture;
  light?: Picture;
  tray?: Picture;
  lid?: Picture;
  closeUp?: CloseUpPicture;
  readonly dishes = new Map<DishSlug, Picture>();

  private readonly jugs = new Map<string, Picture>();
  private readonly asked = new Set<string>();
  private jugKind = '';
  private setNumber = 0;
  private closeUpNumber = 0;
  private lightTall?: boolean;

  constructor(
    private readonly studio: Studio,
    private readonly changed: () => void
  ) {}

  /** Asks for the whole table. Resolves when everything needed for the first look is there. */
  async setTable(screen: Screen, dpr: number): Promise<void> {
    const mine = ++this.setNumber;
    const scale = Math.min(SHARPEST_TABLE, screen.s * dpr);
    const plateScale = (screen.layout.plate / 200) * screen.s * dpr;
    const trayScale = Math.max(trayAtHand(screen).s, trayInFront(screen).s) * dpr;
    const take = async (job: Job, keep: (picture: Picture) => void) => {
      const picture = await this.studio.draw(job);
      if (mine === this.setNumber) keep(picture);
      this.changed();
    };
    const light =
      this.lightTall === screen.tall
        ? []
        : [
            take(
              { kind: 'light', tall: screen.tall },
              (p) => ((this.light = p), (this.lightTall = screen.tall))
            )
          ];
    const firstLook = Promise.all([
      take({ kind: 'table', tall: screen.tall, scale }, (p) => (this.table = p)),
      ...DISHES.map(({ slug }) =>
        take({ kind: 'dish', slug, layer: 'whole', stack: 3, extra: false, scale: plateScale }, (p) =>
          this.dishes.set(slug, p)
        )
      ),
      ...light,
      take({ kind: 'tray', scale: trayScale }, (p) => (this.tray = p))
    ]);
    void take({ kind: 'lid', scale: plateScale }, (p) => (this.lid = p));
    await firstLook;
  }

  async setCloseUp(slug: DishSlug, stack: Stack, extra: boolean, scale: number): Promise<void> {
    const mine = ++this.closeUpNumber;
    const [base, top] = await this.drawPlate(slug, stack, extra, scale);
    if (mine !== this.closeUpNumber) return;
    this.closeUp = { slug, base, top };
    this.changed();
  }

  drawPlate(slug: DishSlug, stack: Stack, extra: boolean, scale: number): Promise<[Picture, Picture]> {
    const plate = { kind: 'dish', slug, stack, extra, scale } as const;
    return Promise.all([
      this.studio.draw({ ...plate, layer: 'base' }),
      this.studio.draw({ ...plate, layer: 'top' })
    ]);
  }

  /** The jug as it should look now, or the nearest one that is ready. */
  jug(slug: DishSlug, tilt: number, ml: number, scale: number): Picture | undefined {
    const sharp = Math.min(SHARPEST_JUG, scale);
    const kind = `${slug} ${sharp.toFixed(3)}`;
    if (kind !== this.jugKind) {
      this.jugKind = kind;
      this.jugs.clear();
      this.asked.clear();
    }
    const filling = fillingOf(ml);
    if (!this.asked.has(`${filling}`)) {
      this.asked.add(`${filling}`);
      for (const t of [0, TILTS, 6, 7, 5, 4, 3, 2, 1]) this.askJug(slug, t, filling, sharp, kind);
      for (const key of this.jugs.keys()) if (Number(key.split(' ')[1]) > filling + 1) this.jugs.delete(key);
    }
    for (let f = filling; f <= FILLINGS; f++) {
      const picture = this.jugs.get(`${tilt} ${f}`);
      if (picture) return picture;
    }
    return this.jugs.get(`${tilt > TILTS / 2 ? TILTS : 0} ${filling}`) ?? this.jugs.values().next().value;
  }

  private askJug(slug: DishSlug, tilt: number, filling: number, scale: number, kind: string): void {
    const job: Job = { kind: 'jug', slug, tilt: tilt / TILTS, full: filling / FILLINGS, scale };
    void this.studio.draw(job).then((picture) => {
      if (kind !== this.jugKind) return;
      this.jugs.set(`${tilt} ${filling}`, picture);
      this.changed();
    });
  }
}

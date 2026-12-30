import { makeCanvas } from '../art/canvas';
import { draw, HALF, type Job } from '../art/jobs';
import { DISHES, type DishSlug } from '../lib/menu';
import { layoutFor } from '../table/layout';
import { REACH, Syrup } from '../table/syrup';
import { SyrupPainter } from '../table/syrup-paint';
import { LOOKS } from '../art/looks';

type G = CanvasRenderingContext2D;

function sheet(w: number, h: number, paint: (g: G) => void): HTMLCanvasElement {
  const { canvas, g } = makeCanvas(w, h);
  paint(g as G);
  return canvas as HTMLCanvasElement;
}

function shadow(g: G, x: number, y: number, r: number, reach: number): void {
  g.save();
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = 'rgba(39,64,124,.3)';
  g.beginPath();
  g.arc(x + reach, y + reach * 1.32, r * 0.985, 0, Math.PI * 2);
  g.fill();
  g.restore();
}

function put(
  g: G,
  picture: CanvasImageSource,
  x: number,
  y: number,
  r: number,
  reach: number = HALF.dish
): void {
  const half = (r * reach) / 200;
  g.drawImage(picture, x - half, y - half, half * 2, half * 2);
}

const dish = (slug: DishSlug, layer: 'whole' | 'base' | 'top', scale: number) =>
  draw({ kind: 'dish', slug, layer, stack: 3, extra: false, scale } satisfies Job);

/** The table with its six plates, without the window light: that comes in when the page is ready. */
function table(tall: boolean, scale: number): HTMLCanvasElement {
  const { w, h, plate, spots } = layoutFor(tall);
  return sheet(w * scale, h * scale, (g) => {
    g.drawImage(draw({ kind: 'table', tall, scale }), 0, 0);
    DISHES.forEach(({ slug }, i) => {
      const [x, y] = spots[i];
      shadow(g, x * scale, y * scale, plate * scale, 18 * scale);
      put(g, dish(slug, 'whole', (plate / 200) * scale), x * scale, y * scale, plate * scale);
    });
  });
}

const W = 1200;
const H = 630;

function lightOver(g: G): void {
  g.globalCompositeOperation = 'multiply';
  g.drawImage(draw({ kind: 'light', tall: false }), 0, 0, 2100 * 0.75, 1240 * 0.75);
  g.globalCompositeOperation = 'source-over';
}

function shareTable(): HTMLCanvasElement {
  return sheet(W, H, (g) => {
    g.drawImage(table(false, 0.75), -330, -30);
    g.translate(-330, -30);
    lightOver(g);
  });
}

function sharePlate(slug: DishSlug): HTMLCanvasElement {
  return sheet(W, H, (g) => {
    g.drawImage(draw({ kind: 'table', tall: false, scale: 1 }), -150, -330);
    shadow(g, 600, 322, 284, 24);
    put(g, dish(slug, 'base', 1.42), 600, 322, 284);
    const syrup = new Syrup(LOOKS[slug].id, 3);
    for (let i = 0; i < 220; i++) {
      const a = i / 14;
      syrup.pour(Math.cos(a) * i * 0.34, Math.sin(a) * i * 0.34, 0.16);
      for (let k = 0; k < 4; k++) syrup.step();
    }
    syrup.settle();
    const painter = new SyrupPainter(LOOKS[slug].syrup);
    painter.paint(syrup);
    put(g, painter.canvas, 600, 322, 284, REACH);
    put(g, dish(slug, 'top', 1.42), 600, 322, 284);
    lightOver(g);
  });
}

const touchIcon = () =>
  sheet(180, 180, (g) => {
    g.fillStyle = '#a5d0e4';
    g.fillRect(0, 0, 180, 180);
    put(g, dish('normal-pancake', 'whole', 0.42), 90, 90, 84);
  });

const WEBP = 'image/webp';
const JPEG = 'image/jpeg';

export const pictures: Record<string, [draw: () => HTMLCanvasElement, type: string, quality: number]> = {
  'table/wide.webp': [() => table(false, 0.6), WEBP, 0.6],
  'table/tall.webp': [() => table(true, 1), WEBP, 0.6],
  'table/tray.webp': [() => draw({ kind: 'tray', scale: 0.88 }) as HTMLCanvasElement, WEBP, 0.6],
  'share/table.jpg': [shareTable, JPEG, 0.82],
  '../app/apple-icon.png': [touchIcon, 'image/png', 1]
};
for (const { slug } of DISHES) {
  pictures[`table/${slug}.webp`] = [() => dish(slug, 'whole', 640 / 428) as HTMLCanvasElement, WEBP, 0.72];
  pictures[`share/${slug}.jpg`] = [() => sharePlate(slug), JPEG, 0.82];
}

export function render(name: string): string {
  const [paint, type, quality] = pictures[name];
  return paint().toDataURL(type, quality).split(',')[1];
}

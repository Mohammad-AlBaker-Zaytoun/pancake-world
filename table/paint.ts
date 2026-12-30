import { INK } from '../art/brush';
import { spout } from '../art/jug';
import { HALF } from '../art/jobs';
import { LOOKS } from '../art/looks';
import { TAU } from '../art/random';
import type { Picture } from '../art/studio';
import { DISHES, type DishSlug } from '../lib/menu';
import type { Camera } from './camera';
import { easeOut, mix, type Glide } from './glide';
import type { JugHand } from './jug-hand';
import { TILTS, type Pictures } from './pictures';
import { closeUp, trayInFront, type Circle, type Place, type Screen } from './screen';
import { REACH, type Syrup } from './syrup';
import type { TrayPlates } from './tray-plates';

/** The plate in front of you. */
export interface OpenPlate {
  slug: DishSlug;
  fromTray: boolean;
  from: Circle | null;
  syrup: Syrup;
  syrupPicture: HTMLCanvasElement;
}

export interface Scene {
  screen: Screen;
  camera: Camera;
  pictures: Pictures;
  open: OpenPlate | null;
  carried: (Circle & { slug: DishSlug }) | null;
  jug: JugHand;
  /** Whether the jug and the syrup are in use, not on their way out. */
  pouringTime: boolean;
  trayPlates: TrayPlates;
  restingTray: Place;
  /** 0 to 1 each: a plate close, the tray in front, the light coming in, the tray leaving, the pale wash. */
  close: Glide;
  tray: Glide;
  light: Glide;
  leaving: Glide;
  wash: number;
  lids: Record<DishSlug, Glide>;
  pops: Record<DishSlug, Glide>;
}

type G = CanvasRenderingContext2D;

export const plateOnScreen = (screen: Screen, camera: Camera, slug: DishSlug): Circle => {
  const [x, y] = screen.layout.spots[DISHES.findIndex((dish) => dish.slug === slug)];
  return { x: x * screen.s - camera.x, y: y * screen.s - camera.y, r: screen.layout.plate * screen.s };
};

function shadow(g: G, x: number, y: number, r: number, reach: number, alpha: number): void {
  g.save();
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = `rgba(39,64,124,${alpha})`;
  g.beginPath();
  g.ellipse(x + reach, y + reach * 1.32, r, r, 0, 0, TAU);
  g.fill();
  g.restore();
}

function plate(g: G, picture: Picture | undefined, { x, y, r }: Circle, reach: number = HALF.dish): void {
  if (!picture) return;
  const half = (r * reach) / 200;
  g.drawImage(picture, x - half, y - half, half * 2, half * 2);
}

export function paint(g: G, dpr: number, now: number, scene: Scene): void {
  const { screen, open } = scene;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const close = open ? scene.close.now : 0;
  const zoom = 1 + 0.16 * close + 0.08 * scene.tray.now;
  const at = open?.from ?? { x: screen.w / 2, y: screen.h / 2 };
  g.save();
  g.translate(at.x, at.y);
  g.scale(zoom, zoom);
  g.translate(-at.x, -at.y);
  paintTable(g, scene);
  for (const { slug } of DISHES) paintPlate(g, scene, slug);
  paintLight(g, scene);
  g.restore();

  if (scene.wash > 0.01) {
    g.fillStyle = `rgba(190,224,238,${0.68 * scene.wash})`;
    g.fillRect(0, 0, screen.w, screen.h);
  }
  paintTray(g, scene, close);
  if (scene.carried) {
    const { slug, ...circle } = scene.carried;
    shadow(g, circle.x, circle.y, circle.r, 34, 0.26);
    plate(g, scene.pictures.dishes.get(slug), circle);
  }
  if (open) paintCloseUp(g, now, scene, open);
}

function paintTable(g: G, { screen, camera, pictures }: Scene): void {
  if (!pictures.table) return;
  const { layout, s, w, h } = screen;
  const height = layout.h * s;
  g.drawImage(pictures.table, -camera.x, -camera.y, layout.w * s, height);
  if (height >= h) return;
  // a very long screen: the cloth goes on, mirrored so that its checks still meet
  const strip = (h - height) / s;
  const px = pictures.table.height / layout.h;
  g.save();
  g.translate(0, height * 2);
  g.scale(1, -1);
  g.drawImage(
    pictures.table,
    0,
    (layout.h - strip) * px,
    pictures.table.width,
    strip * px,
    0,
    height - strip * s,
    w,
    strip * s
  );
  g.restore();
}

function paintPlate(g: G, scene: Scene, slug: DishSlug): void {
  const { screen, camera, open, pictures } = scene;
  if ((open && !open.fromTray && open.slug === slug) || scene.carried?.slug === slug) return;
  const spot = plateOnScreen(screen, camera, slug);
  const { x, y } = spot;
  const r = spot.r * scene.pops[slug].now;
  if (y + r < -40 || y - r > screen.h + 40) return;
  shadow(g, x, y, r * 0.985, (13 * screen.s) / 0.7, 0.3);
  plate(g, pictures.dishes.get(slug), { x, y, r });

  const covered = scene.lids[slug].now;
  if (covered <= 0.01 || !pictures.lid) return;
  const up = 1 - covered;
  shadow(g, x + up * 40, y + up * 60, r * 0.88, 14 + up * 50, 0.3 * covered);
  g.globalAlpha = Math.min(1, covered * 1.6);
  const half = ((r * HALF.lid) / 200) * (1 + up * 0.35);
  g.drawImage(pictures.lid, x - half, y - half - up * r * 0.7, half * 2, half * 2);
  g.globalAlpha = 1;
}

function paintLight(g: G, { screen, camera, pictures, light }: Scene): void {
  if (!pictures.light) return;
  const { layout, s } = screen;
  const away = (1 - light.now) * 260;
  g.globalCompositeOperation = 'multiply';
  g.globalAlpha = light.now;
  g.drawImage(
    pictures.light,
    -camera.x - away,
    -camera.y,
    layout.w * s + away,
    Math.max(screen.h, layout.h * s)
  );
}

function paintTray(g: G, scene: Scene, close: number): void {
  const { screen, pictures, restingTray: rest } = scene;
  const t = scene.tray.now;
  const front = trayInFront(screen);
  const s = mix(rest.s, front.s, t);
  const x = mix(rest.x, front.x, t);
  const gone = easeOut(Math.min(1, scene.leaving.now)) * (screen.h * 0.5 + 260 * s + 80);
  const y = mix(rest.y, front.y, t) - gone + close * 260;
  if (y < -200 * s || y > screen.h + 200 * s) return;

  const turn = mix(-0.05, 0.015, t);
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  g.save();
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = 'rgba(39,64,124,.3)';
  g.beginPath();
  g.roundRect(-200 * s + 12, -135 * s + 17, 400 * s, 270 * s, 46 * s);
  g.fill();
  g.restore();
  if (pictures.tray) {
    g.drawImage(pictures.tray, -HALF.trayX * s, -HALF.trayY * s, HALF.trayX * 2 * s, HALF.trayY * 2 * s);
  }
  g.restore();

  scene.trayPlates.list.forEach((item, i) => {
    const across = (-112 + (i % 3) * 112) * s;
    const down = (i < 3 ? -50 : 56) * s;
    const place = {
      x: x + across * Math.cos(turn) - down * Math.sin(turn),
      y: y + across * Math.sin(turn) + down * Math.cos(turn),
      r: 53 * s
    };
    const e = item.arrival.now;
    const from = item.from ?? place;
    const circle = {
      x: mix(from.x, place.x, e),
      y: mix(from.y, place.y, e) - Math.sin(e * Math.PI) * 60,
      r: mix(from.r, place.r, e)
    };
    shadow(g, circle.x, circle.y, circle.r * 0.98, 5 * s + (1 - e) * 30, 0.3);
    plate(g, item.picture ?? pictures.dishes.get(item.slug), circle);
    if (item.qty > 1 && t > 0.5) paintCount(g, item.qty, circle);
  });
}

function paintCount(g: G, count: number, { x, y, r }: Circle): void {
  const cx = x + r * 0.74;
  const cy = y - r * 0.7;
  g.fillStyle = '#fffdf4';
  g.strokeStyle = INK;
  g.lineWidth = 2.5;
  g.beginPath();
  g.arc(cx, cy, 17, 0, TAU);
  g.fill();
  g.stroke();
  g.fillStyle = INK;
  g.font = `700 17px ${getComputedStyle(g.canvas).fontFamily}`;
  g.textAlign = 'center';
  g.fillText(String(count), cx, cy + 6);
}

function paintCloseUp(g: G, now: number, scene: Scene, open: OpenPlate): void {
  const { pictures } = scene;
  const place = closeUp(scene.screen);
  const from = open.from ?? { x: place.x, y: place.y, r: place.r * 0.5 };
  const e = scene.close.now;
  const circle = { x: mix(from.x, place.x, e), y: mix(from.y, place.y, e), r: mix(from.r, place.r, e) };
  const lifted = Math.sin(Math.min(1, e) * Math.PI) * 26;
  shadow(g, circle.x, circle.y, circle.r * 0.985, 14 + 12 * e + lifted, 0.28);
  const ready = pictures.closeUp?.slug === open.slug ? pictures.closeUp : null;
  plate(g, ready?.base ?? pictures.dishes.get(open.slug), circle);
  plate(g, open.syrupPicture, circle, REACH);
  plate(g, ready?.top, circle);
  if (scene.pouringTime) paintJug(g, now, scene, open, place);
}

function paintJug(g: G, now: number, { jug, pictures }: Scene, open: OpenPlate, place: Circle): void {
  const s = place.r / 200;
  shadow(g, jug.x + jug.tilt * 26 * s, jug.y, 58 * s, (jug.resting ? 16 : 42) * s, 0.26);
  if (jug.pouring) paintStream(g, now, jug, LOOKS[open.slug].syrup.mid, place, s);
  const picture = pictures.jug(open.slug, jug.position, open.syrup.ml, s * (g.getTransform().a || 1));
  const half = HALF.jug * s;
  if (picture) g.drawImage(picture, jug.x - half, jug.y - half, half * 2, half * 2);
}

function paintStream(g: G, now: number, jug: JugHand, color: string, place: Circle, s: number): void {
  const [tipX, tipY] = spout(jug.position / TILTS);
  const x0 = jug.x + (tipX + 6) * s;
  const y0 = jug.y + tipY * s;
  const x1 = place.x + jug.landing.x * s;
  const y1 = place.y + jug.landing.y * s;
  const sway = Math.sin(now / 90) * 1.6 * s;
  const spot = (rx: number, ry: number, fill: string) => {
    g.fillStyle = fill;
    g.beginPath();
    g.ellipse(x1, y1, rx * s, ry * s, 0, 0, TAU);
    g.fill();
  };
  const stream = (width: number, stroke: string) => {
    g.strokeStyle = stroke;
    g.lineWidth = width * s;
    g.beginPath();
    g.moveTo(x0, y0);
    g.quadraticCurveTo(x1 + sway * 0.6 + 2 * s, y0 + s, x1 + sway, y1);
    g.stroke();
  };
  g.lineCap = 'round';
  spot(14, 11, INK);
  spot(11, 8, color);
  stream(13, INK);
  stream(8, color);
  stream(2.2, '#ffe9b8');
}

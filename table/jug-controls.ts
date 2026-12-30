import type { JugHand } from './jug-hand';
import type { closeUp } from './screen';

interface JugControls {
  place: () => ReturnType<typeof closeUp>;
  touched: () => void;
  signal: AbortSignal;
}

const ARROWS: Record<string, readonly [dx: number, dy: number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1]
};

const tips = (e: KeyboardEvent) => e.key === ' ' || e.key === 'Enter';

/** Drag the jug to pour, or move it with the arrow keys and hold Space. */
export function listenToJug(
  element: HTMLElement,
  jug: JugHand,
  { place, touched, signal }: JugControls
): void {
  let offX = 0;
  let offY = 0;
  const on = <K extends keyof HTMLElementEventMap>(type: K, listen: (e: HTMLElementEventMap[K]) => void) =>
    element.addEventListener(
      type,
      (e) => {
        listen(e);
        touched();
      },
      { signal }
    );

  on('pointerdown', (e) => {
    if (e.button) return;
    element.setPointerCapture(e.pointerId);
    offX = jug.x - e.clientX;
    offY = jug.y - e.clientY;
    jug.hold();
  });
  on('pointermove', (e) => jug.moveTo(e.clientX + offX, e.clientY + offY));
  on('pointerup', () => jug.letGo());
  on('pointercancel', () => jug.letGo());
  on('blur', () => jug.letGo());
  on('keydown', (e) => {
    const way = ARROWS[e.key];
    if (!way && !tips(e)) return;
    e.preventDefault();
    if (way) jug.nudge(way[0], way[1], place());
    else jug.tipByKey(true, place());
  });
  on('keyup', (e) => {
    if (tips(e)) jug.tipByKey(false, place());
  });
}

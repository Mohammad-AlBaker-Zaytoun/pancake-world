export type AnyCanvas = HTMLCanvasElement | OffscreenCanvas;
export type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

/** A canvas that works on the page and inside a worker. */
export function makeCanvas(width: number, height: number, readOften = false): { canvas: AnyCanvas; g: Ctx } {
  let canvas: AnyCanvas;
  if (typeof document === 'undefined') canvas = new OffscreenCanvas(width, height);
  else {
    canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
  }
  const g = canvas.getContext('2d', { willReadFrequently: readOften }) as Ctx | null;
  if (!g) throw new Error('This browser gave no 2D canvas');
  return { canvas, g };
}

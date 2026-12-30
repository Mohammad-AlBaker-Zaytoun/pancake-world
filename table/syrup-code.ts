import { GRID } from './syrup';

/*
 * Poured syrup as a short text, so a tray can be saved. Each height becomes one byte (finer steps for thin
 * syrup, which is where the eye looks), runs of dry plate become one count, and the bytes go into base64.
 */

const CELLS = GRID * GRID;
const VERSION = 's1.';
const TALLEST = 4;
const DRY = TALLEST * (0.5 / 255) ** 2;

export function encodeSyrup(height: Float32Array): string {
  let bytes = '';
  for (let i = 0; i < CELLS;) {
    if (height[i] >= DRY) {
      const value = Math.round(Math.sqrt(Math.min(TALLEST, height[i]) / TALLEST) * 255);
      bytes += String.fromCharCode(Math.max(1, value));
      i++;
      continue;
    }
    let run = 1;
    while (run < 255 && i + run < CELLS && height[i + run] < DRY) run++;
    bytes += String.fromCharCode(0, run);
    i += run;
  }
  return VERSION + btoa(bytes);
}

/** Returns null for anything that is not a whole, valid picture. */
export function decodeSyrup(code: string): Float32Array | null {
  if (!code.startsWith(VERSION)) return null;
  let bytes: string;
  try {
    bytes = atob(code.slice(VERSION.length));
  } catch {
    return null;
  }
  const height = new Float32Array(CELLS);
  let cell = 0;
  for (let i = 0; i < bytes.length; i++) {
    const value = bytes.charCodeAt(i);
    if (value) {
      if (cell >= CELLS) return null;
      height[cell++] = (value / 255) ** 2 * TALLEST;
    } else {
      cell += bytes.charCodeAt(++i); // NaN when the text was cut off, and then the check below fails
    }
  }
  return cell === CELLS ? height : null;
}

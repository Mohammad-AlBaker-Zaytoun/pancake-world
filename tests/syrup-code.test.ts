import { describe, expect, it } from 'vitest';
import { MAX_SYRUP_LENGTH } from '@/lib/tray';
import { GRID } from '@/table/syrup';
import { decodeSyrup, encodeSyrup } from '@/table/syrup-code';

const CELLS = GRID * GRID;

/** A round puddle, deep in the middle and thin at the edge, on a dry plate. */
const puddle = () =>
  Float32Array.from({ length: CELLS }, (_, i) => {
    const away = Math.hypot((i % GRID) - GRID / 2, Math.floor(i / GRID) - GRID / 2);
    return Math.max(0, 1.5 * (1 - away / 50));
  });

describe('poured syrup as text', () => {
  it('looks the same after saving', () => {
    const height = puddle();
    const again = decodeSyrup(encodeSyrup(height));
    expect(again).toHaveLength(CELLS);
    const furthest = height.reduce((most, h, i) => Math.max(most, Math.abs(h - again![i])), 0);
    expect(furthest).toBeLessThan(0.02);
  });

  it('keeps a dry plate dry, in a short text', () => {
    const code = encodeSyrup(new Float32Array(CELLS));
    expect(code.length).toBeLessThan(400);
    expect(decodeSyrup(code)!.every((h) => h === 0)).toBe(true);
  });

  it('fits in the saved tray even with syrup in every corner', () => {
    expect(encodeSyrup(new Float32Array(CELLS).fill(9)).length).toBeLessThanOrEqual(MAX_SYRUP_LENGTH);
  });

  it('refuses damaged text', () => {
    const code = encodeSyrup(puddle());
    for (const bad of ['', 's1.', `s2${code.slice(2)}`, code.slice(0, -8), 's1.%%%', `${code}${code}`]) {
      expect(decodeSyrup(bad)).toBeNull();
    }
  });
});

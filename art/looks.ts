import type { DishSlug } from '../lib/menu';
import type { DishLook } from './dishes';
import type { SyrupInk } from './jug';

export type Rgb = [red: number, green: number, blue: number];

export interface SyrupLook extends SyrupInk {
  /** The flat colour used on the paper slip. */
  css: string;
  /** Thin syrup, deep syrup, and the line at its edge. */
  rgb: [thin: Rgb, deep: Rgb, edge: Rgb];
}

export interface Look extends DishLook {
  syrup: SyrupLook;
}

const MAPLE: SyrupLook = {
  deep: '#5a220c',
  mid: '#a4531a',
  css: '#a4531a',
  rgb: [
    [226, 140, 42],
    [150, 66, 18],
    [82, 30, 14]
  ]
};

const CARAMEL: SyrupLook = {
  deep: '#8a4a10',
  mid: '#dd9434',
  css: '#cf7f22',
  rgb: [
    [246, 184, 84],
    [212, 128, 36],
    [92, 40, 14]
  ]
};

const BLOSSOM: SyrupLook = {
  deep: '#a8620c',
  mid: '#f0b53c',
  css: '#e09a20',
  rgb: [
    [255, 204, 92],
    [226, 146, 34],
    [116, 60, 14]
  ]
};

const CHILLI: SyrupLook = {
  deep: '#7c2208',
  mid: '#cc5418',
  css: '#c24c16',
  rgb: [
    [238, 126, 40],
    [186, 66, 18],
    [92, 26, 12]
  ]
};

/** How each pancake on the menu is drawn, by its slug. */
export const LOOKS: Record<DishSlug, Look> = {
  'normal-pancake': { id: 'normal', plate: 'blue', seed: 11, syrup: MAPLE },
  'berry-pile': { id: 'berry', plate: 'white', seed: 23, syrup: MAPLE },
  'banana-walnut': { id: 'banana', plate: 'green', seed: 37, syrup: MAPLE },
  'cocoa-hazelnut': { id: 'cocoa', plate: 'pink', seed: 41, syrup: CARAMEL },
  'ashta-atayef': { id: 'ashta', plate: 'mustard', seed: 53, syrup: BLOSSOM },
  'egg-and-zaatar': { id: 'egg', plate: 'red', seed: 61, syrup: CHILLI }
};

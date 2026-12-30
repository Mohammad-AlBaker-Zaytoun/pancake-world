export const TASTES = ['sweet', 'fruity', 'nutty', 'savoury'] as const;
export type Taste = (typeof TASTES)[number];

/** How many pancakes are on a plate, and what that adds to or takes off the plate's price. */
export const COUNT_PRICE_CENTS = { 2: -80, 3: 0, 5: 160 } as const;
export type PancakeCount = keyof typeof COUNT_PRICE_CENTS;
export const PANCAKE_COUNTS: readonly PancakeCount[] = [2, 3, 5];
export const DEFAULT_COUNT: PancakeCount = 3;

export interface Dish {
  slug: string;
  name: string;
  /** Price of a plate of three. */
  cents: number;
  tastes: readonly Taste[];
  text: string;
  contains: string;
  extra: { label: string; cents: number };
  syrup: string;
}

/**
 * Normal Pancake is the one item the shop has always listed, at the same price and address.
 * The other five were written for this demo.
 */
export const DISHES = [
  {
    slug: 'normal-pancake',
    name: 'Normal Pancake',
    cents: 299,
    tastes: ['sweet'],
    text: 'A classic buttermilk pancake, served with maple syrup.',
    contains: 'wheat, milk, egg',
    extra: { label: 'A second pat of butter', cents: 50 },
    syrup: 'Maple syrup'
  },
  {
    slug: 'berry-pile',
    name: 'Berry Pile',
    cents: 450,
    tastes: ['sweet', 'fruity'],
    text: 'Small pancakes around cold yoghurt, raspberries and blueberries.',
    contains: 'wheat, milk, egg',
    extra: { label: 'More berries', cents: 90 },
    syrup: 'Maple syrup'
  },
  {
    slug: 'banana-walnut',
    name: 'Banana Walnut',
    cents: 420,
    tastes: ['fruity', 'nutty'],
    text: 'Overlapping pancakes with sliced banana and toasted walnuts.',
    contains: 'wheat, milk, egg, walnuts',
    extra: { label: 'More banana', cents: 70 },
    syrup: 'Maple syrup'
  },
  {
    slug: 'cocoa-hazelnut',
    name: 'Cocoa Hazelnut',
    cents: 480,
    tastes: ['sweet', 'nutty'],
    text: 'Dark cocoa pancakes, roasted hazelnuts and shards of chocolate.',
    contains: 'wheat, milk, egg, hazelnuts',
    extra: { label: 'More hazelnuts', cents: 80 },
    syrup: 'Caramel'
  },
  {
    slug: 'ashta-atayef',
    name: 'Ashta Atayef',
    cents: 520,
    tastes: ['sweet', 'nutty'],
    text: 'Folded pancakes filled with ashta cream, dipped in pistachio.',
    contains: 'wheat, milk, pistachios',
    extra: { label: 'More pistachio', cents: 90 },
    syrup: 'Orange blossom syrup'
  },
  {
    slug: 'egg-and-zaatar',
    name: 'Egg and Zaatar',
    cents: 490,
    tastes: ['savoury'],
    text: 'A plain stack under a fried egg, with zaatar and tomatoes.',
    contains: 'wheat, milk, egg, sesame',
    extra: { label: 'A second egg', cents: 100 },
    syrup: 'Chilli honey'
  }
] as const satisfies readonly Dish[];

export type DishSlug = (typeof DISHES)[number]['slug'];

export function findDish(slug: string): Dish | undefined {
  return DISHES.find((dish) => dish.slug === slug);
}

export function getDish(slug: DishSlug): Dish {
  return DISHES.find((dish) => dish.slug === slug)!;
}

export function isDishSlug(value: unknown): value is DishSlug {
  return typeof value === 'string' && findDish(value) !== undefined;
}

export function isPancakeCount(value: unknown): value is PancakeCount {
  return PANCAKE_COUNTS.some((count) => count === value);
}

export function isTaste(value: unknown): value is Taste {
  return TASTES.some((taste) => taste === value);
}

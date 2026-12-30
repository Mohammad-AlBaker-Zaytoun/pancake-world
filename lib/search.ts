import { DISHES, isTaste, type Dish, type DishSlug, type Taste } from './menu';

export const SORTS = ['menu', 'price-asc', 'price-desc', 'name'] as const;
export type Sort = (typeof SORTS)[number];

export interface MenuQuery {
  text: string;
  taste: Taste | null;
  sort: Sort;
}

export const EMPTY_QUERY: Readonly<MenuQuery> = { text: '', taste: null, sort: 'menu' };
export const MAX_SEARCH_LENGTH = 80;

/** Makes "Za'atar", "zaatar" and "Zaâtar" the same word. */
function fold(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f'\u2018\u2019\u02bc`]/g, '')
    .toLowerCase();
}

function matchesText(dish: Dish, text: string): boolean {
  const words = fold(text).split(/\s+/).filter(Boolean);
  const haystack = fold([dish.name, dish.text, dish.syrup, ...dish.tastes].join(' '));
  return words.every((word) => haystack.includes(word));
}

const COMPARE: Record<Sort, (a: Dish, b: Dish) => number> = {
  menu: () => 0,
  'price-asc': (a, b) => a.cents - b.cents,
  'price-desc': (a, b) => b.cents - a.cents,
  name: (a, b) => a.name.localeCompare(b.name, 'en')
};

/** The plates that fit the search, in the chosen order. */
export function searchMenu({ text, taste, sort }: MenuQuery): DishSlug[] {
  return DISHES.filter((dish: Dish) => (!taste || dish.tastes.includes(taste)) && matchesText(dish, text))
    .sort(COMPARE[sort])
    .map((dish) => dish.slug);
}

/** Reads ?q=&taste=&sort= from an address. Anything unknown is ignored. */
export function parseMenuQuery(params: Pick<URLSearchParams, 'get'>): MenuQuery {
  const taste = params.get('taste');
  const sort = params.get('sort');
  return {
    text: (params.get('q') ?? '').trim().slice(0, MAX_SEARCH_LENGTH),
    taste: isTaste(taste) ? taste : null,
    sort: SORTS.find((known) => known === sort) ?? 'menu'
  };
}

/** The opposite of parseMenuQuery: '' or '?q=...'. */
export function menuQueryString({ text, taste, sort }: MenuQuery): string {
  const params = new URLSearchParams();
  if (text.trim()) params.set('q', text.trim());
  if (taste) params.set('taste', taste);
  if (sort !== 'menu') params.set('sort', sort);
  return params.size ? `?${params}` : '';
}

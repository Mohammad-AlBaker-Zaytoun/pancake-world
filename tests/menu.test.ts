import { describe, expect, it } from 'vitest';
import { DISHES } from '@/lib/menu';
import { formatMoney, plateCents, totalCents } from '@/lib/price';
import { EMPTY_QUERY, menuQueryString, parseMenuQuery, searchMenu } from '@/lib/search';
import sitemap from '@/app/sitemap';

const search = (change: object) => searchMenu({ ...EMPTY_QUERY, ...change });

describe('prices', () => {
  it('keeps Normal Pancake at $2.99', () => {
    expect(formatMoney(plateCents({ slug: 'normal-pancake', count: 3, extra: false }))).toBe('$2.99');
  });
  it('adds the number of pancakes and the extra', () => {
    expect(plateCents({ slug: 'normal-pancake', count: 2, extra: false })).toBe(219);
    expect(plateCents({ slug: 'normal-pancake', count: 5, extra: true })).toBe(509);
  });
  it('totals in whole cents', () => {
    const lines = DISHES.map(({ slug }) => ({ slug, count: 3 as const, extra: true, qty: 9 }));
    expect(totalCents(lines)).toBe(9 * (299 + 450 + 420 + 480 + 520 + 490 + 50 + 90 + 70 + 80 + 90 + 100));
    expect(totalCents([])).toBe(0);
  });
  it('writes money', () => {
    expect([0, 5, 120, -80].map(formatMoney)).toEqual(['$0.00', '$0.05', '$1.20', '\u2212$0.80']);
  });
});

describe('search', () => {
  it('finds nothing for a word that is not there', () => expect(search({ text: 'zzz' })).toEqual([]));
  it.each(['zaatar', "Za'atar", 'ZA’ATAR', 'zaâtar'])('finds zaatar written as %s', (text) => {
    expect(search({ text })).toEqual(['egg-and-zaatar']);
  });
  it('needs every word, in any order', () => {
    expect(search({ text: '  walnuts   banana ' })).toEqual(['banana-walnut']);
    expect(search({ text: 'walnuts egg' })).toEqual([]);
  });
  it('treats special characters as plain text', () => expect(search({ text: '.*' })).toEqual([]));
  it('filters by taste together with the text', () => {
    expect(search({ taste: 'nutty' })).toEqual(['banana-walnut', 'cocoa-hazelnut', 'ashta-atayef']);
    expect(search({ taste: 'nutty', text: 'caramel' })).toEqual(['cocoa-hazelnut']);
  });
  it('sorts without changing the menu itself', () => {
    const before = DISHES.map((dish) => dish.slug);
    expect(search({ sort: 'price-asc' })[0]).toBe('normal-pancake');
    expect(search({ sort: 'price-desc' })[0]).toBe('ashta-atayef');
    expect(search({ sort: 'name' })[0]).toBe('ashta-atayef');
    expect(search({})).toEqual(before);
  });
});

describe('menu address', () => {
  it('reads and writes the same query', () => {
    const query = { text: 'egg & honey', taste: 'savoury', sort: 'price-asc' } as const;
    expect(parseMenuQuery(new URLSearchParams(menuQueryString(query)))).toEqual(query);
    expect(menuQueryString(EMPTY_QUERY)).toBe('');
  });
  it('ignores unknown values, including sorts of the old site', () => {
    expect(parseMenuQuery(new URLSearchParams('taste=salty&sort=trending-desc'))).toEqual(EMPTY_QUERY);
  });
  it('shortens an endless search', () => {
    expect(parseMenuQuery(new URLSearchParams({ q: 'x'.repeat(5000) })).text).toHaveLength(80);
  });
});

it('lists every dish and no redirected address in the sitemap', () => {
  const urls = sitemap().map((entry) => entry.url);
  expect(urls).toHaveLength(DISHES.length + 2);
  expect(urls).toContain('https://pancake.zaytounsolutions.com/product/normal-pancake');
});

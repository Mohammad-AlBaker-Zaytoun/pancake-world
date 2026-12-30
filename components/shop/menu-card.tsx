'use client';

import { getDish, TASTES, type DishSlug } from '@/lib/menu';
import { formatMoney } from '@/lib/price';
import { EMPTY_QUERY, MAX_SEARCH_LENGTH, type MenuQuery, type Sort } from '@/lib/search';
import { plateAddress } from '../address';
import { setMenuQuery } from '../menu-query';
import { InPageLink } from './in-page-link';
import { Paper } from './paper';

const SORT_NAMES: Record<Sort, string> = {
  menu: 'menu order',
  'price-asc': 'price, low first',
  'price-desc': 'price, high first',
  name: 'name'
};

interface MenuCardProps {
  query: MenuQuery;
  found: readonly DishSlug[];
  onOpen(slug: DishSlug): void;
  onAbout(): void;
  onClose(): void;
}

export function MenuCard({ query, found, onOpen, onAbout, onClose }: MenuCardProps) {
  const { text, taste, sort } = query;
  return (
    <section className="menu" aria-label="Menu">
      <Paper seed={7} />
      <div className="menu-text">
        <p className="mark" aria-hidden="true">
          Pancake
          <br />
          Paradise
        </p>
        <h2 className="sheet-only">Menu</h2>
        <p className="concept">
          Pull a plate close and pour the syrup. This is a demo shop, so the prices are made up.
        </p>
        <label className="find needs-js">
          <span className="vh">Search the menu</span>
          <input
            type="search"
            placeholder="Search the menu"
            autoComplete="off"
            enterKeyHint="search"
            maxLength={MAX_SEARCH_LENGTH}
            value={text}
            onChange={(e) => setMenuQuery({ text: e.target.value })}
          />
        </label>
        <div className="tastes needs-js" role="group" aria-label="Taste">
          {TASTES.map((word) => (
            <button
              key={word}
              type="button"
              aria-pressed={word === taste}
              onClick={() => setMenuQuery({ taste: word === taste ? null : word })}
            >
              {word}
            </button>
          ))}
        </div>
        {found.length > 0 ? (
          <ul className="list">
            {found.map((slug) => (
              <li key={slug}>
                <InPageLink href={plateAddress(slug)} act={() => onOpen(slug)}>
                  <span>{getDish(slug).name}</span>
                  <b>{formatMoney(getDish(slug).cents)}</b>
                </InPageLink>
              </li>
            ))}
          </ul>
        ) : (
          <p className="none">
            No plate matches{text.trim() && ` “${text.trim()}”`}
            {taste && ` in ${taste}`}.{' '}
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.closest('.menu')?.querySelector('input')?.focus();
                setMenuQuery({ ...EMPTY_QUERY, sort });
              }}
            >
              Show every plate
            </button>
          </p>
        )}
        <p className="vh" role="status">
          {found.length === 1 ? '1 plate' : `${found.length} plates`} shown
        </p>
        <label className="sort needs-js">
          Sort by{' '}
          <select value={sort} onChange={(e) => setMenuQuery({ sort: e.target.value as Sort })}>
            {Object.entries(SORT_NAMES).map(([value, name]) => (
              <option key={value} value={value}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <InPageLink className="link about-link" href="/about" act={onAbout}>
          About the shop
        </InPageLink>
      </div>
      <button type="button" className="close-menu sheet-only" onClick={onClose}>
        Close menu
      </button>
    </section>
  );
}

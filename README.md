# Pancake Paradise

A hand-drawn breakfast table you can order from. Pull a plate close, pour the syrup yourself, put the plate on a tray and order.

Live: <https://pancake.zaytounsolutions.com>

**This is a demo shop.** Normal Pancake at $2.99 is the item the site has always listed. The other five plates, their prices and their ingredients are samples. An order gets a demo ticket number: nothing is stored, sent or charged.

## How it works

- **Menu** (`lib/menu.ts`, `lib/search.ts`): six plates, with search, taste filters and sorting. Search ignores accents and apostrophes, so "za'atar" and "zaatar" find the same plate.
- **Prices** (`lib/price.ts`): whole cents everywhere, so totals never pick up rounding errors.
- **Tray** (`lib/tray.ts`, `lib/tray-store.ts`): up to six lines of up to nine plates, kept in the browser and shared between tabs. Saved data is checked line by line when it is read. If the browser is out of space the syrup is dropped before the plates are, and if saving is blocked the tray still works until the page closes.
- **Order** (`app/api/orders/route.ts`, `lib/order.ts`): the server checks every line and works out the price itself. If its total differs from the one on screen, it refuses the order.
- **Old addresses** (`next.config.ts`): `/products`, the real collections and `/contact` lead to their new place. Unknown ones are a 404.
- **Security headers** (`next.config.ts`): the page may only load things from its own address.

The table, the plates and the syrup are drawn by code. There are no photographs.

## Run it

Needs Node.js 24. No environment variables.

```bash
npm install
npm run dev
```

## Check it

```bash
npm run lint
npm run typecheck
npm test
npm run build && npm start
```

`npm run test:page` uses the built page with mouse, keyboard and touch at six screen sizes. It needs Microsoft Edge and a server at `http://127.0.0.1:4392`:

```bash
npx next start -H 127.0.0.1 -p 4392
npm run test:page
```

`npm run pictures` draws the first-look and share pictures in `public/` again after a change in `art/`.

## Credits

- The site began as a fork of [panini-cake](https://github.com/stefanogali/panini-cake) by Stefano Galiffa (MIT), which builds on Next.js Commerce by Vercel (MIT). This version was rewritten, and what remains of theirs is small, mostly configuration. Both notices are kept in [LICENSE](LICENSE) and [license.md](license.md).
- Fonts: Darumadrop One and Shantell Sans, both under the SIL Open Font License.

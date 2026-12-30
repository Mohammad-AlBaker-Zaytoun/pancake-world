/*
 * Uses the real page the way people do, with mouse, keyboard and touch, and reports what does not work.
 *   npm run build && npx next start -H 127.0.0.1 -p 4392
 *   npm run test:page        (needs Microsoft Edge; another address can be given after --)
 * Set PICTURES to a folder to keep a picture of every size.
 */
import { chromium } from 'playwright-core';

const site = process.argv[2] ?? 'http://127.0.0.1:4392';
const pictures = process.env.PICTURES;

const DESKTOP = { viewport: { width: 1440, height: 900 } };
const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const STORE = 'pancake-paradise';

let failed = 0;
function check(what, passed, detail = '') {
  if (!passed) failed++;
  console.log(passed ? 'ok  ' : 'FAIL', what, passed ? '' : detail);
}

const wait = (ms) => new Promise((go) => setTimeout(go, ms));
const browser = await chromium.launch({ channel: 'msedge', headless: true });

/** Opens an address in a fresh browser profile and listens for anything that goes wrong on the way. */
async function open(options, address = '/', { prepare, ready = true, expectErrors = false } = {}) {
  const context = await browser.newContext(options);
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  page.on('pageerror', (error) => check(`${address}: no script error`, false, error.stack));
  page.on('console', (message) => {
    if (!expectErrors && ['error', 'warning'].includes(message.type())) {
      check(`${address}: quiet console`, false, message.text());
    }
  });
  page.on('request', (request) => {
    if (!request.url().startsWith(site) && !/^(data|blob):/.test(request.url())) {
      check(`${address}: no request to another site`, false, request.url());
    }
  });
  if (prepare) await page.addInitScript(prepare);
  await page.goto(site + address);
  if (ready) await tableReady(page);
  return page;
}

const tableReady = async (page) => {
  await page.waitForSelector('.stage[data-ready="true"]', { state: 'attached' });
  await wait(500);
};
const mode = (page) => page.locator('.stage').getAttribute('data-mode');
const path = (page) => new URL(page.url()).pathname;
const text = (page, selector) => page.locator(selector).innerText();
const trayTag = (page) => text(page, '.tray-button .tag');
const syrup = async (page) => parseInt(await text(page, '.slip .row span'), 10) || 0;
const put = (page) => page.click('.slip .go');

async function centre(page, selector) {
  const box = await page.locator(selector).boundingBox();
  return [box.x + box.width / 2, box.y + box.height / 2];
}

async function drag(page, from, ...stops) {
  await page.mouse.move(...from);
  await page.mouse.down();
  for (const stop of stops) await page.mouse.move(...stop, { steps: 7 });
  await page.mouse.up();
}

const plate = (slug) => `[data-plate="${slug}"]`;

async function withMouse() {
  const page = await open(DESKTOP);
  await drag(page, await centre(page, plate('normal-pancake')), [700, 500], [1250, 840]);
  await wait(700);
  check('a plate dropped on the tray', (await trayTag(page)) === '1 plate, $2.99', await trayTag(page));
  await page.click('.toast button');
  check('taken off again', (await trayTag(page)) === 'The tray is empty', await trayTag(page));

  const [x, y] = await centre(page, plate('berry-pile'));
  await drag(page, [x, y], [x - 20, y + 150]);
  await wait(300);
  check('pulling a plate opens it', path(page) === '/product/berry-pile', page.url());
  check('its name is the title', (await page.title()).startsWith('Berry Pile'), await page.title());
  await page.goBack();
  await wait(500);
  check('Back puts it back', path(page) === '/' && (await mode(page)) === 'table', page.url());
  await page.goForward();
  await wait(300);
  check('Forward pulls it close again', (await mode(page)) === 'plate');
  await page.keyboard.press('Escape');
  await wait(600);
  const focused = await page.evaluate(() => document.activeElement?.getAttribute('data-plate'));
  check('Escape gives the focus back to the plate', focused === 'berry-pile', focused);
  await drag(page, [x, y], [x - 120, y - 20]);
  check('a sideways drag lets go', (await mode(page)) === 'table');

  const items = page.locator('.list li');
  await page.click('.tastes button:has-text("nutty")');
  check('taste filter', (await items.count()) === 3);
  await wait(500);
  check('taste is in the address', page.url().endsWith('?taste=nutty'), page.url());
  await page.reload();
  await tableReady(page);
  check('taste survives a reload', (await items.count()) === 3);
  await page.fill('.find input', '<b>ZZZ');
  check('no match says so', /No plate matches “<b>ZZZ” in nutty/.test(await text(page, '.none')));
  await page.click('.none button');
  check('show every plate', (await items.count()) === 6);
  await page.fill('.find input', "za'atar");
  check('spelling of zaatar', (await items.count()) === 1);
  check('one plate is singular', (await text(page, '.menu [role=status]')) === '1 plate shown');
  await page.locator('.list a').first().click();
  await page.goBack();
  await page.waitForURL('**/?q=*').catch(() => {});
  check('a quick choice keeps the search in the address', page.url().endsWith('?q=za%27atar'), page.url());
  await page.fill('.find input', '');
  await page.selectOption('.sort select', 'price-desc');
  check('sort by price', (await items.first().innerText()).startsWith('Ashta'));
  await page.context().close();
}

async function withKeyboard() {
  const page = await open(DESKTOP);
  await page.locator('.list a').first().focus();
  await page.keyboard.press('Enter');
  await wait(800);
  const heading = await page.evaluate(() => document.activeElement?.id);
  check('focus goes to the slip', heading === 'slip-title', heading);
  await page.locator('.jug').focus();
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.down(' ');
  await wait(1500);
  await page.keyboard.up(' ');
  await wait(700);
  const ml = await syrup(page);
  check('pour with the keyboard', ml > 5, ml);
  await page.locator('[name=count][value="5"]').check({ force: true });
  await page.locator('.extra input').check({ force: true });
  check('price of five and butter', (await text(page, '.slip .go')).includes('$5.09'));
  await put(page);
  await wait(900);
  await page.click('.tray-button');
  await wait(600);
  const line = await text(page, '.lines strong');
  check('the bill says what was poured', /5 pancakes, .*butter, \d+ ml maple/is.test(line), line);
  for (let i = 0; i < 10; i++) await page.click('[aria-label^="One more"]', { force: true });
  check('nine at most', (await text(page, '.qty output')) === '9');
  check('total', (await text(page, '.total')).includes('$45.81'), await text(page, '.total'));

  await page.reload();
  await tableReady(page);
  check('the tray survives a reload', (await text(page, '.total')).includes('$45.81'));
  await page.click('.qty .link');
  await wait(800);
  check('Change keeps the syrup', Math.abs((await syrup(page)) - ml) <= 1, await syrup(page));
  await page.click('text=Start the syrup again');
  await page.locator('[name=count][value="2"]').check({ force: true });
  await put(page);
  await wait(600);
  const changed = await text(page, '.lines strong');
  check('the change is saved', /2 pancakes.*no syrup/is.test(changed), changed);
  check('and leads back to the tray', path(page) === '/tray', page.url());
  await page.context().close();
}

async function fullTrayAndOrder() {
  const page = await open(DESKTOP, '/product/normal-pancake', { expectErrors: true });
  check('an address opens its plate', (await mode(page)) === 'plate');
  for (let i = 0; i < 6; i++) {
    if (i) await page.locator('.list a').nth(i).click();
    await wait(500);
    await page.click('text=Pour it for me');
    await wait(1200);
    await put(page);
    await wait(700);
  }
  check('six plates', (await trayTag(page)).startsWith('6 plates'), await trayTag(page));
  await page.locator('.list a').first().click();
  await put(page);
  check('a full tray says so', /holds six/.test(await text(page, '.toast')), await text(page, '.toast'));
  await page.keyboard.press('Escape');
  await wait(500);
  await page.click('.tray-button');
  await wait(900);
  if (pictures) await page.screenshot({ path: `${pictures}/tray-full.png` });
  await page.route('**/api/orders', (route) => route.abort());
  await page.click('.slip .go');
  await page.waitForSelector('.problem');
  check('a failed order keeps the tray', (await page.locator('.lines li').count()) === 6);
  await page.unroute('**/api/orders');

  await page.route('**/api/orders', async (route) => {
    await wait(700);
    await route.continue().catch(() => {});
  });
  await page.click('.slip .go');
  check(
    'the tray is locked while ordering',
    await page.locator('[aria-label^="One more"]').first().isDisabled()
  );
  await page.keyboard.press('Escape');
  await wait(1300);
  check('leaving before the ticket keeps the tray', (await trayTag(page)).startsWith('6 plates'));
  await page.unroute('**/api/orders');
  await page.click('.tray-button');
  await wait(600);
  await page.click('.slip .go');
  await page.waitForSelector('text=Off to the kitchen');
  const ticket = await text(page, '.slip');
  check('the ticket says it is a demo', /DEMO-.*nothing was charged/s.test(ticket), ticket);
  await wait(900);
  if (pictures) await page.screenshot({ path: `${pictures}/ticket.png` });
  await page.click('.slip .go');
  await wait(500);
  check('a new tray is empty', (await trayTag(page)) === 'The tray is empty', await trayTag(page));
  await page.context().close();
}

async function withTouch() {
  const page = await open(PHONE);
  const client = await page.context().newCDPSession(page);
  const touch = (type, x, y) =>
    client.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  await page.touchscreen.tap(...(await centre(page, plate('cocoa-hazelnut'))));
  await wait(900);
  check('a tap opens a plate', path(page) === '/product/cocoa-hazelnut', page.url());
  const [x, y] = await centre(page, '.jug');
  await touch('touchStart', x, y);
  for (let i = 0; i < 20; i++) {
    await touch('touchMove', x - 20 - i * 4, y - 60 - i * 4);
    await wait(70);
  }
  await touch('touchEnd');
  await wait(600);
  check('pour with a finger', (await syrup(page)) > 5, await syrup(page));
  await page.tap('.slip .go');
  await wait(900);
  const [px, py] = await centre(page, plate('berry-pile'));
  await touch('touchStart', px, py);
  await wait(450);
  await touch('touchMove', px, py + 100);
  await touch('touchMove', 300, 800);
  await touch('touchEnd');
  await wait(700);
  check('press and carry to the tray', /2 plates/.test(await trayTag(page)), await trayTag(page));
  await page.tap('.menu-button');
  await wait(600);
  check('the menu comes up', (await mode(page)) === 'menu');
  await page.tap('.about-link');
  await wait(500);
  check('about the shop', path(page) === '/about', page.url());
  await page.goBack();
  await wait(400);
  check('Back from the card', (await mode(page)) === 'table', await mode(page));
  await page.context().close();
}

async function badStorage() {
  const damaged = `localStorage.setItem(Object.keys(localStorage)[0] ?? '${STORE}', '{"broken')`;
  let page = await open(DESKTOP);
  await drag(page, await centre(page, plate('normal-pancake')), [1250, 840]);
  await wait(500);
  await page.evaluate(damaged);
  await page.reload();
  await tableReady(page);
  check('damaged saved data gives an empty tray', (await trayTag(page)) === 'The tray is empty');
  await page.context().close();

  const blocked = () => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('blocked', 'SecurityError');
      }
    });
  };
  page = await open(DESKTOP, '/', { prepare: blocked });
  await drag(page, await centre(page, plate('normal-pancake')), [1250, 840]);
  await wait(400);
  const note = await text(page, '.toast');
  check('blocked storage still works, and says so', /does not save/.test(note), note);
  await page.context().close();
}

async function withoutScript() {
  const page = await open({ ...DESKTOP, javaScriptEnabled: false }, '/', { ready: false });
  check('no script: the menu is there', await page.locator('.list a').first().isVisible());
  await page.locator('.list a').nth(1).click();
  const slip = await text(page, '.slip');
  check('no script: a plate has its text and price', /Berry Pile.*Contains.*\$4\.50/s.test(slip), slip);
  check('no script: no button that does nothing', !(await page.locator('.slip .go').isVisible()));
  check('no script: it says what is missing', /need JavaScript/.test(await text(page, 'main')));
  if (pictures) await page.screenshot({ path: `${pictures}/no-script.png`, fullPage: true });
  await page.context().close();

  const lost = await open(DESKTOP, '/product/waffle', { ready: false, expectErrors: true });
  check('an unknown plate says so', /No such plate/.test(await text(lost, 'main')));
  await lost.context().close();
}

/** Plates that still lie under the tray when the table is pushed all the way up. */
function underTray() {
  const tray = document.querySelector('.tray-button').getBoundingClientRect();
  const note = document.querySelector('.tray-button .tag').getBoundingClientRect();
  return [...document.querySelectorAll('.plates a')]
    .filter((plate) => {
      const { right, bottom } = plate.getBoundingClientRect();
      return bottom > note.top && right > Math.min(tray.left, note.left);
    })
    .map((plate) => plate.textContent);
}

/** Text and buttons that stick out of the window, or a slip that hides part of itself without a way to scroll. */
function cutOff() {
  const seen = (element) => element.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  const parts = '.slip h1, .slip button, .slip a, .slip label, .label, .tag, .toast:not(.off)';
  return [...document.querySelectorAll(parts)]
    .filter((element) => seen(element) && !element.closest('.no-label'))
    .filter((element) => {
      const { left, right, top, bottom } = element.getBoundingClientRect();
      if (left < -1 || right > innerWidth + 1) return true;
      // the table and the text of a slip can be moved up and down
      return !element.closest('.plates, .slip-text') && (top < -1 || bottom > innerHeight + 1);
    })
    .map((element) => element.textContent);
}

/** The menu of a tall screen: scrolled to its end, the words stay on the paper and clear of the button. */
async function menuSheet(page, size) {
  await page.click('.menu-button');
  await wait(200);
  const row = await page.locator('.tastes button').evaluateAll((all) => all.map((word) => word.offsetTop));
  check(`${size}: the tastes fit on one row`, new Set(row).size === 1, row);
  const clear = await page.locator('.menu-text').evaluate((words) => {
    words.scrollTop = words.scrollHeight;
    const paper = words.parentElement.getBoundingClientRect();
    const { left, right, top, bottom } = document.querySelector('.close-menu').getBoundingClientRect();
    const under = document.elementsFromPoint((left + right) / 2, (top + bottom) / 2)[1];
    return words.getBoundingClientRect().bottom < paper.bottom - 11 && ['H2', 'DIV'].includes(under.tagName);
  });
  check(`${size}: the menu stays on its paper`, clear);
  if (pictures) await page.screenshot({ path: `${pictures}/${size}-menu.png` });
  await page.click('.close-menu');
}

async function everySize() {
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [768, 1024],
    [1440, 900],
    [1366, 640],
    [844, 390]
  ]) {
    const page = await open({ viewport: { width, height }, reducedMotion: 'reduce' });
    for (const address of ['/', '/product/cocoa-hazelnut', '/about', '/tray']) {
      if (address !== '/') {
        await page.goto(site + address);
        await tableReady(page);
      }
      const out = await page.evaluate(cutOff);
      check(`${width}x${height} ${address}: nothing cut off`, !out.length, out);
      const name = address.split('/').pop() || 'table';
      if (pictures) await page.screenshot({ path: `${pictures}/${width}x${height}-${name}.png` });
    }
    await page.goto(site);
    await tableReady(page);
    if (height > width) await menuSheet(page, `${width}x${height}`);
    await page.mouse.move(width / 2, height / 2);
    await page.mouse.wheel(0, 3000);
    await wait(300);
    const hidden = await page.evaluate(underTray);
    check(`${width}x${height}: every plate can be seen whole`, !hidden.length, hidden);
    await page.context().close();
  }
}

try {
  for (const part of [
    withMouse,
    withKeyboard,
    fullTrayAndOrder,
    withTouch,
    badStorage,
    withoutScript,
    everySize
  ]) {
    await part().catch((error) => check(part.name, false, error.message));
  }
} finally {
  await browser.close();
}
console.log(failed ? `${failed} failed` : 'all passed');
process.exitCode = failed ? 1 : 0;

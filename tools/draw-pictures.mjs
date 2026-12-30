/*
 * Draws the ready-made pictures in public/ with the same code that draws the page:
 * the first look of the table and of each plate, and the share pictures.
 * Run it after a change in art/:  npm run pictures   (needs Microsoft Edge)
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { build } from 'vite';

const root = fileURLToPath(new URL('..', import.meta.url));

const bundle = await build({
  root,
  configFile: false,
  logLevel: 'error',
  build: {
    write: false,
    lib: { entry: 'tools/first-look.ts', formats: ['iife'], name: 'FirstLook' }
  }
});
const { code } = (Array.isArray(bundle) ? bundle[0] : bundle).output[0];

const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  const page = await browser.newPage();
  await page.addScriptTag({ content: code });
  const names = await page.evaluate(() => Object.keys(window.FirstLook.pictures));
  for (const name of names) {
    const base64 = await page.evaluate((picture) => window.FirstLook.render(picture), name);
    const file = `${root}/public/${name}`;
    await mkdir(file.slice(0, file.lastIndexOf('/')), { recursive: true });
    const bytes = Buffer.from(base64, 'base64');
    await writeFile(file, bytes);
    console.log(name, `${Math.round(bytes.length / 1024)} KB`);
  }
} finally {
  await browser.close();
}

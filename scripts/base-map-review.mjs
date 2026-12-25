// Round 3 reader and reader-before capture the untouched app. Other labels
// exercise the chart renderer alone at fixed, repeatable camera positions.
import { chromium } from 'playwright';
import { areas, views, reviewFolder } from './base-map-frames.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const round = process.env.ATLAS_REVIEW_ROUND ?? '1';
const root = reviewFolder(round),
  third = round.startsWith('3');
const [label, port = third ? '4263' : '4257', ...requested] = process.argv.slice(2);
assert(
  label &&
    /^[a-z0-9-]+$/.test(label) &&
    /^\d+$/.test(port) &&
    requested.every((w) => Object.hasOwn(areas, w)),
);
const reader = third && ['reader', 'reader-before'].includes(label);
const dir = root + label;
mkdirSync(root, { recursive: true });
// Fail before launching Chrome if this round's evidence already exists.
mkdirSync(dir, { recursive: !third });
const origin = 'http://127.0.0.1:' + port;
const browser = await chromium.launch({
  channel: process.env.FICTION_ATLAS_BROWSER_CHANNEL || 'chrome',
  headless: true,
});
const errors = [],
  results = [];
async function openPage(width) {
  const page = await browser.newPage({ viewport: { width, height: 800 }, reducedMotion: 'reduce' });
  await page.routeWebSocket(/.*/, () => {});
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text().slice(0, 360));
  });
  return page;
}
try {
  for (const world of Object.keys(areas)) {
    if (requested.length && !requested.includes(world)) continue;
    const start = Date.now();
    if (reader) {
      for (const width of [1280, 680]) {
        const page = await openPage(width);
        await page.goto(origin + '/?world=' + world);
        await page.locator('#search:enabled').waitFor({ timeout: 15000 });
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(440);
        assert.equal(await page.locator('#library').inputValue(), world);
        assert.equal(await page.locator('#map').getAttribute('data-view'), 'world');
        const name = world + '-' + width;
        results.push({
          name,
          title: await page.title(),
          distance: Number(await page.locator('#map').getAttribute('data-distance')),
        });
        await page.screenshot({ path: dir + '/' + name + '.png' });
        await page.close();
      }
      continue;
    }
    const page = await openPage(1280);
    await page.route('**/reader/main.ts*', (route) =>
      route.fulfill({
        contentType: 'application/javascript',
        body: `
      import {startLibrary} from '/reader/library.ts';
      import {WorldMap} from '/engine/renderer/world-map.ts';
      document.head.insertAdjacentHTML('beforeend','<style>body{margin:0}#atlas>*:not(#map),#map>*:not(canvas){display:none}#map,canvas{display:block;width:100vw;height:100vh}</style>');
      startLibrary((pack,scene)=>{
        const m=new WorldMap(scene,document.querySelector('#map'),document.querySelector('#labels'),()=>{},()=>{},()=>{});
        if(!m.available)throw Error('WebGL unavailable');
        window.showArea=([x,z,w,h])=>{
          m.pose={x,z,y:0,yaw:0,distance:Math.max(h,w/m.aspect())/(2*Math.tan(Math.PI/10))};
          m.hasSize=true;
          m.queue();
          return new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve({pose:m.pose,triangles:m.renderer.info.render.triangles}))));
        };
      },()=>{});
    `,
      }),
    );
    await page.goto(origin + '/?world=' + world);
    await page
      .waitForFunction(() => window.showArea !== undefined, null, { timeout: 20000 })
      .catch((e) => {
        throw Error(errors.join('\n') || e.message);
      });
    for (const width of [1280, 680]) {
      await page.setViewportSize({ width, height: 800 });
      // A pending ResizeObserver can reset the first pose to the installed
      // default. Allow the observer to finish and verify each exact frame.
      await page.evaluate(
        () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
      );
      for (const [view, [, frame]] of views(world, round !== '1')) {
        const response = await page.evaluate((rect) => window.showArea(rect), frame);
        const [x, z, w, h] = frame;
        const target = Math.max(h, w / (width / 800)) / (2 * Math.tan(Math.PI / 10));
        assert.deepEqual(
          response.pose,
          { x, z, y: 0, yaw: 0, distance: target },
          world + ' ' + view + ' ' + width,
        );
        assert(response.triangles > 0);
        const name = world + '-' + view + '-' + width;
        results.push({ name, frame, ...response });
        await page.screenshot({ path: dir + '/' + name + '.png' });
      }
    }
    console.log(world, Date.now() - start, 'ms');
    await page.close();
  }
  assert.deepEqual(errors, []);
  writeFileSync(dir + '/frames.json', JSON.stringify(results, null, 2));
} finally {
  await browser.close();
}

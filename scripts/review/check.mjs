// Check the actual file-based gallery, including links created by JavaScript.
// The optional contact sheet uses one view per study, up to eight pairs.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
const [name, option] = process.argv.slice(2);
assert(name && /^[a-z0-9-]+$/.test(name) && (!option || option === '--sheet'));
const folder = '.review/' + name;
const browser = await chromium.launch({ channel: process.env.FICTION_ATLAS_BROWSER_CHANNEL ?? 'chrome' });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 820 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('requestfailed', (req) => errors.push(req.url()));
  await page.goto(pathToFileURL(folder + '/index.html').href);
  const divider = page.locator('#split');
  await divider.focus();
  await page.keyboard.press('ArrowLeft');
  assert.equal(await divider.inputValue(), '49');
  assert.equal(
    await page.locator('.stage').evaluate((stage) => stage.style.getPropertyValue('--split')),
    '49%',
  );
  const count = await page.evaluate(async (makeSheet) => {
    const { frames } = JSON.parse(document.querySelector('#captures').textContent);
    const samples = new Map();
    for (const frame of frames) {
      for (const path of frame.images) {
        const image = new Image();
        image.src = path;
        await image.decode();
        if (image.naturalWidth !== frame.width || image.naturalHeight !== frame.height)
          throw Error(path + ' has the wrong dimensions');
      }
      if (!samples.has(frame.release) || (frame.angle === 'approach' && frame.layer === 'lit'))
        samples.set(frame.release, frame);
    }
    if (makeSheet) {
      const sheet = document.createElement('div');
      sheet.style =
        'display:grid;grid-template-columns:1fr 1fr;gap:4px;padding:8px;background:#101b20;color:white';
      const picks = samples.size === 1 ? frames : [...samples.values()];
      for (const frame of picks.slice(0, 8)) {
        for (const [i, path] of frame.images.entries()) {
          const tile = document.createElement('div');
          tile.textContent = [i ? 'After' : 'Before', frame.release, frame.angle, frame.layer].join(' · ');
          const image = new Image();
          image.src = path;
          image.style = 'display:block;width:100%;height:330px;object-fit:contain';
          await image.decode();
          tile.append(image);
          sheet.append(tile);
        }
      }
      document.body.replaceChildren(sheet);
    }
    return frames.length;
  }, option === '--sheet');
  assert(count > 0);
  assert.deepEqual(errors, []);
  if (option)
    writeFileSync(folder + '/contact.png', await page.screenshot({ fullPage: true }), { flag: 'wx' });
  console.log(count, 'matched pairs decoded. Slider keyboard control passed.');
} finally {
  await browser.close();
}

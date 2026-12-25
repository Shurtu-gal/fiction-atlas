// Check the actual file-based gallery, including links created by JavaScript.
// The optional contact sheet uses one view per study, up to eight pairs.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
const [name, ...options] = process.argv.slice(2);
assert(name && /^[a-z0-9-]+$/.test(name));
assert(options.every((flag) => ['--sheet', '--identical'].includes(flag)));
const makeSheet = options.includes('--sheet');
const folder = '.review/' + name;
const browser = await chromium.launch({ channel: process.env.FICTION_ATLAS_BROWSER_CHANNEL ?? 'chrome' });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 820 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('requestfailed', (req) => errors.push(req.url()));
  const gallery = pathToFileURL(folder + '/index.html');
  await page.goto(gallery.href);
  const divider = page.locator('#split');
  await divider.focus();
  await page.keyboard.press('ArrowLeft');
  assert.equal(await divider.inputValue(), '49');
  assert.equal(
    await page.locator('.stage').evaluate((stage) => stage.style.getPropertyValue('--split')),
    '49%',
  );
  const pairs = await page.evaluate(async (makeSheet) => {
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
    return frames.map(({ images }) => images);
  }, makeSheet);
  const count = pairs.length;
  assert(count > 0);
  assert.deepEqual(errors, []);
  // Exact file identity is useful for a refactor. Artwork passes expect differences.
  if (options.includes('--identical')) {
    const changes = [];
    for (const images of pairs) {
      const [left, right] = images.map((path) => readFileSync(new URL(path, gallery)));
      if (!left.equals(right)) changes.push(images[1]);
    }
    assert.deepEqual(changes, [], 'PNG files differ: ' + changes.join(', '));
    console.log(count, 'byte-identical PNG pairs.');
  }
  if (makeSheet)
    writeFileSync(folder + '/contact.png', await page.screenshot({ fullPage: true }), { flag: 'wx' });
  console.log(count, 'matched pairs decoded. Slider keyboard control passed.');
} finally {
  await browser.close();
}

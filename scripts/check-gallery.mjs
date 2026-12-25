import { chromium } from 'playwright';
import { strict as assert } from 'node:assert';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const art = process.argv.includes('--art');
const gallery = resolve(art ? '.review/goal2b' : '.review/goal2', 'compare.html');
const browser = await chromium.launch({ channel: process.env.FICTION_ATLAS_BROWSER_CHANNEL || 'chrome' });
try {
  const page = await browser.newPage();
  const errors = [];
  let pairs = 0;
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(pathToFileURL(gallery).href);
  for (const width of ['desktop', 'split']) {
    await page.selectOption('#size', width);
    for (const mode of ['1x', '2x', 'flatMaterials', 'reducedMotion']) {
      await page.selectOption('#ratio', mode);
      const scenes = await page
        .locator('#pose option:enabled')
        .evaluateAll((nodes) => nodes.map((node) => node.value));
      const full = mode === '1x' || mode === '2x';
      assert.equal(scenes.length, full ? (art ? 13 : 9) : 3);
      for (const scene of scenes) {
        await page.selectOption('#pose', scene);
        const images = await page.locator('#pair img').evaluateAll((elements) =>
          Promise.all(
            elements.map(async (image) => {
              await image.decode();
              return { file: image.src, width: image.naturalWidth, height: image.naturalHeight };
            }),
          ),
        );
        assert.equal(images.length, 2);
        const [after, before] = images;
        const file = width + '-' + mode + '-' + scene + '.png';
        assert.ok(after.file.endsWith('final/' + file) && before.file.endsWith('before/' + file));
        assert.ok(
          after.width && after.height && before.width === after.width && before.height === after.height,
        );
        pairs++;
      }
    }
    const movies = await page.locator('video').evaluateAll((elements) =>
      Promise.all(
        elements.map(async (movie) => {
          await movie.play();
          movie.pause();
          if (!movie.videoWidth || !(movie.duration > 0)) throw Error('Empty recording');
          return movie.currentSrc;
        }),
      ),
    );
    assert.equal(movies.length, 2);
    for (const [index, dir] of ['before', 'final'].entries()) {
      assert.ok(movies[index].endsWith(dir + '/' + width + '-1x-journey.mp4'));
    }
  }
  await page.locator('#bar').press('End');
  assert.equal(await page.locator('#pair').evaluate((el) => el.style.getPropertyValue('--split')), '100%');
  assert.deepEqual(errors, []);
  console.log(pairs + ' matched pairs, four movies and the comparison slider verified.');
} finally {
  await browser.close();
}

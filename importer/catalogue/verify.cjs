// Test a real copy outside the repository and open it with all network requests disabled.
const { chromium } = require('playwright');
const fs = require('node:fs/promises');
const { pathToFileURL } = require('node:url');
const { join, resolve } = require('node:path');
const { tmpdir } = require('node:os');
const { createHash } = require('node:crypto');
const assert = require('node:assert/strict');
async function verify() {
  const copy = await fs.mkdtemp(join(tmpdir(), 'atlas-copy-'));
  let browser;
  try {
    await fs.cp(resolve(process.env.ARCHIVE_DIR || 'research'), copy, {
      recursive: true,
      filter: (path) => !path.endsWith('/portable'),
    });
    const { records } = JSON.parse(await fs.readFile(join(copy, 'inventory.json'), 'utf8'));
    const ids = new Set(records.map((r) => r.id));
    const index = new Map(records.map((r) => [r.id, r]));
    const additions = records.filter((r) => r.tags?.includes('Goal 1B') && r.image);
    const cities = records.filter((r) => r.placeType === 'city');
    assert(cities.length >= 164);
    for (const r of records.filter((r) => r.placeType)) {
      assert.equal(r.coverage, Object.keys(r.pictures)[0] || 'No dedicated image');
      for (const [group, refs] of Object.entries(r.pictures)) {
        for (const ref of refs) {
          const related = index.get(ref);
          assert(related.image && related.series === r.series, ref);
          if (group === 'Depiction')
            assert(
              !['Site analogue', 'Landscape comparison'].includes(related.category) && related.kind !== 'map',
              ref,
            );
          if (group === 'Map detail') assert.equal(related.kind, 'map');
        }
      }
    }
    for (const r of additions) {
      assert(r.accessed && r.design && r.note && r.pair?.length === 2 && !r.duplicates, r.id);
      if (r.download) assert(r.download.startsWith('https://') && r.url, r.id);
    }
    for (const [place, study] of [
      ['aroughs', 22],
      ['daret', 10],
    ]) {
      const entry = index.get('inheritance/places-' + place);
      assert.equal(entry.studies[0], 'inheritance/settlements-' + study);
      assert.equal(entry.design, index.get(entry.studies[0]).design);
    }
    assert(index.get('asoiaf/relief-13').pair.includes('asoiaf/recon-20'));
    assert(index.get('malazan/field-6').pair.includes('malazan/field-0'));
    assert(index.get('inheritance/field-0').pair.includes('inheritance/companion-4'));
    assert.equal(ids.size, records.length);
    const photos = new Set();
    const artists = records.filter((r) => r.status === 'Saved artwork');
    const boards = records.filter((r) => r.status === 'Board or album');
    assert.equal(new Set(artists.map((r) => r.sha256)).size, artists.length);
    const series = [...new Set(records.map((r) => r.series))];
    assert.equal(series.length, 4);
    for (const id of series) {
      const group = artists.filter((r) => r.series === id);
      assert(group.length >= 8, id + ' has fewer than eight art references');
      assert(new Set(group.map((r) => r.creator)).size >= 3, id + ' has fewer than three creators');
      for (const r of group) {
        assert(
          !r.duplicates && r.pair?.length === 2 && r.image && r.download && r.accessed && r.design && r.note,
          r.id,
        );
        assert.equal(r.pair[0], r.id);
        assert(
          r.links.some((k) => records.find((i) => i.id === k).visuals?.includes(r.id)),
          r.id,
        );
      }
    }
    for (const pin of ['854839573066909336', '343469909110045948', '438186238761903978']) {
      assert(
        boards.some((r) => r.url.includes(pin) && r.image && r.sha256),
        'Missing supplied pin ' + pin,
      );
    }
    for (const r of records) {
      assert(!/[?&]token=/i.test(r.download || ''), 'Remove temporary download tokens from ' + r.id);
      if (r.temporaryLink) assert(r.url && r.image, r.id + ' needs its source page and offline file');
    }
    assert(boards.filter((r) => r.category === 'Aerial series').length >= 16);
    for (const r of records) {
      for (const key of ['links', 'studies', 'regional', 'pair', 'duplicates', 'visuals']) {
        for (const ref of r[key] || []) assert(ids.has(ref), r.id + ' has a broken ' + key + ' reference');
      }
      for (const key of [
        'creator',
        'source',
        'place',
        'realm',
        'region',
        'era',
        'rights',
        'inspection',
        'precision',
        'note',
      ]) {
        assert(r[key], r.id + ' missing ' + key);
      }
      if (['place', 'terrain'].includes(r.kind))
        assert(r.design && (r.studies?.length || r.regional?.length), r.id);
      if (!r.image) continue;
      const buf = await fs.readFile(join(copy, r.image));
      assert.equal(createHash('sha256').update(buf).digest('hex'), r.sha256, r.id);
      photos.add(r.image);
    }
    for (const f of await fs.readdir(copy, { recursive: true })) {
      if (/\.(png|jpe?g|webp|gif)$/i.test(f)) assert(photos.has(f), f + ' missing from inventory');
    }
    browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome', headless: true });
    const p = await browser.newPage({ offline: true });
    const errors = [];
    p.setDefaultTimeout(5500);
    p.on('request', (req) => {
      if (!req.url().startsWith('file:')) errors.push(req.url());
    });
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('requestfailed', (r) => errors.push(r.url()));
    await p.goto(pathToFileURL(join(copy, 'index.html')).href);
    assert(await p.locator('main').isHidden());
    await p.click('#enter');
    assert.equal(await p.evaluate(() => window.ARCHIVE.records.length), records.length);
    const files = await p.evaluate(async () => {
      const images = window.ARCHIVE.records.filter((r) => r.image);
      for (const r of images) {
        let im = new Image();
        im.src = r.image;
        try {
          await im.decode();
        } catch {
          throw Error(r.image);
        }
        if (r.download && r.dimensions !== im.naturalWidth + ' × ' + im.naturalHeight)
          throw Error(
            'Wrong dimensions ' +
              r.image +
              ' ' +
              im.naturalWidth +
              'x' +
              im.naturalHeight +
              ' vs ' +
              r.dimensions,
          );
      }
      const ids = new Set(window.ARCHIVE.records.map((r) => r.id));
      for (const r of window.ARCHIVE.records) for (const k of r.links || []) if (!ids.has(k)) throw Error(k);
      return images.length;
    });
    assert.equal(await p.locator('#art').getAttribute('aria-pressed'), 'true');
    const first = await p
      .locator('.card img')
      .evaluateAll((imgs) => imgs.slice(0, 4).map((i) => i.getAttribute('src').split('/')[0]));
    assert.equal(new Set(first).size, 4);
    for (const width of [1280, 680, 380]) {
      await p.setViewportSize({ width, height: 850 });
      assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      if (process.env.CAPTURE)
        await p.screenshot({ path: join(process.env.CAPTURE, 'art-' + width + '.png') });
    }
    await p.setViewportSize({ width: 1280, height: 850 });
    await p.click('#filters summary');
    await p.selectOption('#creator', artists[0].creator);
    assert.equal(
      await p.locator('.card').count(),
      artists.filter((r) => r.creator === artists[0].creator).length,
    );
    await p.click('#filters summary');
    for (const id of series) {
      await p.click('#art');
      await p.selectOption('#series', id);
      assert.equal(
        await p.locator('.card img').count(),
        Math.min(30, artists.filter((r) => r.series === id).length),
      );
      await p.locator('.card > button').first().click();
      await p.getByRole('button', { name: 'Compare these images' }).click();
      assert.equal(await p.locator('.duo .inspect img').count(), 2);
      assert(await p.locator('.duo article').first().getByText('Image online ↗').isVisible());
      await p.keyboard.press('Escape');
    }
    await p.click('#latest');
    await p.check('#images');
    assert.equal(await p.locator('#count').innerText(), additions.length + ' references');
    await p.click('#models');
    const builds = records.filter((r) => r.image && (r.category === 'Reconstruction' || r.kind === 'model'));
    assert.equal(await p.locator('#count').innerText(), builds.length + ' references');
    for (const id of series) {
      await p.selectOption('#series', id);
      assert.equal(
        await p.locator('#count').innerText(),
        builds.filter((r) => r.series === id).length + ' references',
      );
    }
    await p.selectOption('#series', 'malazan');
    await p.fill('#q', 'spawn v1');
    await p.locator('.card > button').first().click();
    assert.equal(await p.locator('.inspect img').getAttribute('src'), index.get('malazan/field-6').image);
    await p.keyboard.press('Escape');
    await p.click('#places');
    assert.equal(await p.locator('#count').innerText(), cities.length + ' places');
    for (const id of series) {
      await p.selectOption('#series', id);
      assert.equal(
        await p.locator('#count').innerText(),
        cities.filter((r) => r.series === id).length + ' places',
      );
    }
    await p.selectOption('#series', 'inheritance');
    await p.selectOption('#pictureType', 'Analogue');
    assert.equal(
      await p.locator('#count').innerText(),
      cities.filter((r) => r.series === 'inheritance' && r.coverage === 'Analogue').length + ' places',
    );
    await p.selectOption('#pictureType', 'Depiction');
    await p.fill('#q', 'Ilirea');
    for (const width of [1280, 680, 380]) {
      await p.setViewportSize({ width, height: 850 });
      assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await p.locator('.card > button').first().click();
      assert.equal(await p.locator('#content h3').innerText(), 'Urû’baen');
      assert(await p.locator('#viewer').evaluate((n) => n.scrollWidth <= n.clientWidth + 1));
      const target = p.locator('.pictures button').filter({ hasText: 'under the stone shelf' });
      await target.click();
      await p.getByRole('button', { name: 'Compare these images' }).click();
      assert.deepEqual(
        await p.locator('.duo .inspect img').evaluateAll((imgs) => imgs.map((im) => im.getAttribute('src'))),
        index.get('inheritance/field-0').pair.map((k) => index.get(k).image),
      );
      await p.click('#previous');
      await p.click('#previous');
      assert.equal(await p.locator('#content h3').innerText(), 'Urû’baen');
      await p.keyboard.press('Escape');
    }
    await p.setViewportSize({ width: 1280, height: 850 });
    await p.click('#reset');
    await p.selectOption('#series', 'inheritance');
    if (process.env.CAPTURE) await p.screenshot({ path: join(process.env.CAPTURE, 'place-index.png') });
    console.log(
      additions.length +
        ' new images, ' +
        builds.length +
        ' builds, ' +
        cities.length +
        ' city records checked.',
    );
    await p.click('#designs');
    const designs = records.filter((r) => Number.isInteger(r.designOrder));
    assert.equal(await p.locator('.card').count(), designs.length);
    for (const id of series) assert(designs.filter((r) => r.series === id).length >= 4);
    for (let i = 0; i < designs.length; i++) {
      const card = p.locator('.card').nth(i);
      const expected = await card.locator('img').evaluateAll((imgs) => imgs.map((im) => im.src));
      assert.equal(expected.length, 2);
      await card.locator('button').click();
      assert.deepEqual(
        await p.locator('.duo .inspect img').evaluateAll((imgs) => imgs.map((im) => im.src)),
        expected,
      );
      await p.keyboard.press('Escape');
    }
    await p.click('#pins');
    for (const set of [
      'Aerial series',
      'Winterfell layouts',
      'Place montages',
      'Imgur albums',
      'Regional comparisons',
    ]) {
      await p.locator('#collections [data-set="' + set + '"]').click();
      assert.equal(await p.locator('.card img').count(), boards.filter((b) => b.category === set).length);
    }
    await p.locator('#collections [data-set=""]').click();
    await p.fill('#q', 'Winterfell');
    assert((await p.locator('.card').count()) >= 8);
    await p.click('#context');
    assert((await p.locator('.card img').count()) > 5);
    await p.click('#maps');
    await p.fill('#q', 'Seven Cities');
    assert((await p.locator('.card img').count()) >= 2);
    await p.click('#online');
    assert.equal(await p.locator('.card img').count(), 0);
    await p.click('#all');
    console.log(
      artists.length +
        ' finished artworks, ' +
        boards.length +
        ' board/album references and all downloaded dimensions checked.',
    );
    for (const width of [1280, 680, 380]) {
      await p.setViewportSize({ width, height: 850 });
      await p.click('#reset');
      await p.check('#images');
      assert((await p.locator('.card').count()) >= 2);
      await p.locator('.card footer button').nth(0).click();
      await p.locator('.card footer button').nth(1).click();
      await p.click('#compare');
      assert.equal(await p.locator('.duo article').count(), 2);
      const frames = p.locator('.duo .inspect');
      const sliders = p.locator('.duo input[type=range]');
      await sliders.first().press('End');
      assert.equal(await sliders.first().inputValue(), '5');
      assert.equal(await sliders.last().inputValue(), '1');
      await p.locator('.duo').getByText('Rotate ↻').first().click();
      assert(
        await frames
          .first()
          .evaluate((n) => n.scrollWidth > n.clientWidth || n.scrollHeight > n.clientHeight),
      );
      assert(
        await frames
          .first()
          .locator('img')
          .evaluate((n) => n.style.transform.includes('90deg')),
      );
      assert(
        await frames
          .last()
          .locator('img')
          .evaluate((n) => n.style.transform.includes('(0deg)')),
      );
      await p.locator('.duo').getByText('Fit').first().click();
      assert.equal(await sliders.first().inputValue(), '1');
      assert(await p.locator('#viewer').evaluate((n) => n.scrollWidth <= n.clientWidth + 1));
      await p.keyboard.press('Escape');
      await p.locator('#tray button').first().click();
      await p.locator('#tray button').first().click();
      assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      if (process.env.CAPTURE)
        await p.screenshot({ path: join(process.env.CAPTURE, 'catalogue-' + width + '.png') });
    }
    for (const [k, q] of [
      ['malazan', 'Darujhistan'],
      ['inheritance', 'Ellesmera'],
      ['middle-earth', 'Rivendell'],
      ['asoiaf', 'Winterfell'],
    ]) {
      await p.click('#reset');
      await p.selectOption('#series', k);
      await p.fill('#q', q);
      await p.locator('.card > button').first().click();
      assert(await p.locator('#viewer').isVisible());
      await p.keyboard.press('Escape');
    }
    await p.click('#reset');
    await p.fill('#q', 'Caitly');
    assert.equal(await p.locator('.card strong').first().innerText(), 'Catlin River');
    await p.click('#reset');
    await p.selectOption('#series', 'malazan');
    await p.selectOption('#status', 'Sheet only');
    await p.selectOption('#kind', 'place');
    assert((await p.locator('.card').count()) > 0);
    await p.locator('#filters summary').click();
    const sample = records.find((r) => r.series === 'malazan' && r.status === 'Sheet only');
    for (const k of ['realm', 'region', 'era']) await p.selectOption('#' + k, sample[k]);
    assert((await p.locator('.card').count()) > 0);
    await p.click('#coverage');
    assert.equal(await p.locator('#content article').count(), 4);
    const pairs = records.filter((r) => r.kind === 'study' && r.pair);
    assert.equal(await p.locator('#content .study').count(), pairs.length);
    for (const r of pairs) {
      await p.getByRole('button', { name: r.title, exact: true }).click();
      await p.getByRole('button', { name: 'Compare these images' }).click();
      const src = await p
        .locator('#content .inspect img')
        .evaluateAll((images) => images.map((i) => i.getAttribute('src')));
      assert.deepEqual(
        src,
        r.pair.map((k) => records.find((row) => row.id === k).image),
      );
      assert(await p.locator('#viewer').evaluate((n) => n.scrollWidth <= n.clientWidth + 1));
      await p.click('#previous');
      assert.equal(await p.locator('#content h3').innerText(), r.title);
      await p.keyboard.press('Escape');
      await p.click('#coverage');
    }
    await p.keyboard.press('Escape');
    const baselines = records.filter((r) => r.kind === 'baseline' && r.pair);
    for (const r of baselines) {
      await p.click('#baselines');
      const title = records.find((row) => row.id === r.pair[1]).title;
      await p.getByRole('button', { name: r.title + ' ↔ ' + title, exact: true }).click();
      assert.equal(await p.locator('.duo article').count(), 2);
      assert.equal(await p.locator('.duo h3').first().innerText(), r.title);
      assert.equal(await p.locator('.duo h3').last().innerText(), title);
      await p.keyboard.press('Escape');
    }
    await p.click('#lock');
    assert(await p.locator('main').isHidden());
    assert.deepEqual(errors, []);
    console.log(
      'Copied archive works offline at 3 widths. Verified four series, alias and filters, ' +
        pairs.length +
        ' study pairs, ' +
        baselines.length +
        ' atlas comparisons, zoom, rotation, privacy screen and ' +
        files +
        ' image decodes.',
    );
  } finally {
    await browser?.close();
    await fs.rm(copy, { recursive: true, force: true });
  }
}
verify().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});

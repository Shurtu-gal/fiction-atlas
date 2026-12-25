import { expect, test, type Page } from '@playwright/test';

function collectErrors(page: Page, errors: string[]) {
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' && /WebGL|THREE|shader/i.test(m.text())) errors.push(m.text());
  });
}
async function open(page: Page, name: string) {
  await page.locator('#search').fill(name);
  await page.locator('#entries').getByText(name, { exact: true }).first().click();
}
async function capture(page: Page, tag: string) {
  if (!process.env.ATLAS_TOUR) return;
  await page.waitForTimeout(400);
  await page.screenshot({
    path: '.review/' + process.env.ATLAS_TOUR + '/' + page.viewportSize()!.width + '-' + tag + '.png',
  });
}
for (const width of [1280, 680]) {
  test(
    'a printed city replaces the regional fallback only after the correct map · ' + width,
    async ({ page }) => {
      test.setTimeout(48000);
      const errors: string[] = [];
      collectErrors(page, errors);
      await page.setViewportSize({ width, height: 850 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto('/?world=asoiaf');
      const volume = page.locator('#volume'),
        search = page.locator('#search'),
        plans = page.locator('#plans');
      const list = page.locator('#entries'),
        map = page.locator('#map'),
        note = page.locator('#reading-note');
      await expect(search).toBeEnabled();
      await expect(plans).toBeHidden();
      await search.fill('Dragonpit');
      await expect(list).not.toContainText('Dragonpit');
      await open(page, 'King’s Landing');
      await open(page, 'King’s Landing');
      await expect(map).toHaveAttribute('data-view', 'terrain');
      await capture(page, 'earlier-capital');
      await volume.selectOption('a-clash-of-kings');
      await expect(plans).toBeVisible();
      await open(page, 'King’s Landing');
      await expect(plans).toHaveText('Explore city');
      await plans.click();
      await expect(map).toHaveAttribute('data-view', 'terrain');
      await expect(note).toContainText('A Clash of Kings');
      await capture(page, 'printed-capital');
      for (const name of ['The Red Keep', 'River Gate (Mud Gate)', 'River Row']) {
        await open(page, name);
        await expect(page.locator('#details')).toContainText('A Clash of Kings');
        await capture(page, name.split(' ').join('-'));
      }
      await volume.selectOption('a-storm-of-swords');
      await expect(search).toBeEnabled();
      await open(page, 'Dragonpit');
      await expect(page.locator('#details')).toContainText('A Clash of Kings');
      let release!: () => void;
      const held = new Promise<void>((r) => (release = r));
      await page.route('**/a-game-of-thrones/start.json', async (route) => {
        await held;
        await route.continue();
      });
      await volume.selectOption('a-game-of-thrones');
      try {
        await expect(search).toBeDisabled();
        await expect(page.locator('#details')).toBeHidden();
        await expect(plans).toBeHidden();
        await expect(map).not.toHaveAttribute('data-feature', 'dragonpit');
        await expect(list).not.toContainText('Dragonpit');
      } finally {
        release();
      }
      await expect(search).toBeEnabled();
      await search.fill('Dragonpit');
      await expect(list).not.toContainText('Dragonpit');
      await expect(plans).toBeHidden();
      expect(errors).toEqual([]);
    },
  );
}

const settings = [
  {
    series: 'inheritance',
    book: 'eldest',
    place: 'Ellesméra',
    cases: [
      ['chapter-25', 'wood'],
      ['chapter-26', 'glade'],
      ['chapter-27', 'loft'],
      ['chapter-26', 'glade'],
      ['chapter-25', 'wood'],
    ],
  },
  {
    series: 'middle-earth',
    book: 'fellowship',
    place: 'Hobbiton',
    cases: [
      ['prologue', 'meadow'],
      ['chapter-1', 'hill-village'],
      ['prologue', 'meadow'],
    ],
  },
];
for (const width of [1280, 680])
  for (const { series, book, place, cases } of settings) {
    test('a local approach follows reading progress · ' + place + ' · ' + width, async ({ page }) => {
      test.setTimeout(60000);
      await page.setViewportSize({ width, height: 850 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      const errors: string[] = [],
        files: string[] = [],
        scans = new Set<string>();
      collectErrors(page, errors);
      page.on('request', (r) => {
        if (r.url().includes('/checkpoints/')) files.push(new URL(r.url()).pathname);
      });
      page.on('response', (r) => {
        if (r.ok() && /aerial_grass_rock|forest_ground_04/.test(r.url())) scans.add(r.url());
      });
      await page.goto('/?world=' + series);
      const map = page.locator('#map'),
        picker = page.locator('#checkpoint'),
        search = page.locator('#search');
      await expect(search).toBeEnabled();
      if ((await page.locator('#volume').inputValue()) !== book)
        await page.locator('#volume').selectOption(book);
      await expect(search).toBeEnabled();
      for (const [i, [chapter, form]] of cases.entries()) {
        await picker.selectOption(chapter);
        await expect(search).toBeEnabled();
        await expect(map).not.toHaveAttribute('data-approach');
        if (i === 0) expect(scans.size).toBe(0);
        if (i === 1) await capture(page, series + '-world');
        await open(page, place);
        await expect(map).toHaveAttribute('data-view', 'region');
        if (i === 1) await capture(page, series + '-region');
        await open(page, place);
        await expect(map).toHaveAttribute('data-view', 'terrain');
        await expect(map).toHaveAttribute('data-approach', form);
        if (form === 'loft' || form === 'glade' || form === 'hill-village')
          await expect(page.locator('#reading-note')).toContainText('¶');
        if (form !== 'loft') await expect(page.locator('#map-note')).not.toContainText('eyrie');
        if (i === 1) await expect.poll(() => scans.size).toBe(4);
        await capture(page, series + '-' + i + '-' + form);
      }
      await page.locator('#overview').click();
      await expect(map).toHaveAttribute('data-view', 'world');
      await expect(picker).toHaveValue(cases.at(-1)![0]);
      expect(errors).toEqual([]);
      expect(files.filter((path) => !path.startsWith('/checkpoints/' + series + '/'))).toEqual([]);
    });
  }

for (const width of [1280, 680])
  test(
    'standing roads share the release of their sheet and vanish mid-descent · ' + width,
    async ({ page }) => {
      const errors: string[] = [];
      collectErrors(page, errors);
      await page.setViewportSize({ width, height: 850 });
      await page.goto('/?world=middle-earth');
      const picker = page.locator('#checkpoint'),
        search = page.locator('#search'),
        roads = page.locator('[data-standing-road]');
      const map = page.locator('#map'),
        list = page.locator('#entries');
      await expect(search).toBeEnabled();
      await expect(roads).toHaveCount(0);
      await search.fill('Bywater Road');
      await expect(list).not.toContainText('Bywater Road');
      await picker.selectOption('prologue');
      await expect(roads).toHaveCount(7);
      expect(
        await roads.evaluateAll((nodes) => nodes.map((n) => n.getAttribute('data-standing-road')).sort()),
      ).toEqual([
        'budgeford-lane',
        'bywater-road',
        'ferry-lane',
        'great-east-road-shire',
        'hobbiton-hill-lane',
        'shire-causeway',
        'stock-road-east',
      ]);
      await open(page, 'Great East Road');
      await expect(page.locator('#details')).toContainText('A Part of the Shire');
      await expect(page.locator('[data-standing-road="great-east-road-shire"]')).toBeVisible();
      await page.waitForTimeout(850);
      await capture(page, 'east-road');
      await picker.selectOption('chapter-1');
      await expect(search).toBeEnabled();
      await open(page, 'Hobbiton');
      await open(page, 'Hobbiton');
      await expect(map).toHaveAttribute('data-approach', 'hill-village');
      let release!: () => void;
      const hold = new Promise<void>((r) => (release = r));
      await page.route('**/fellowship/start.json', async (route) => {
        await hold;
        await route.continue();
      });
      await picker.selectOption('start');
      try {
        await expect(search).toBeDisabled();
        await expect(map).not.toHaveAttribute('data-approach');
        await expect(roads).toHaveCount(0);
        await expect(page.locator('#details')).toBeHidden();
      } finally {
        release();
      }
      await expect(search).toBeEnabled();
      await search.fill('Bywater Road');
      await expect(list).not.toContainText('Bywater Road');
      await page.waitForTimeout(950);
      await expect(map).not.toHaveAttribute('data-approach');
      await expect(roads).toHaveCount(0);
      expect(errors).toEqual([]);
    },
  );

for (const width of [1280, 680])
  test('riverbank buildings follow their source across volumes · ' + width, async ({ page }) => {
    test.setTimeout(60000);
    const errors: string[] = [];
    collectErrors(page, errors);
    await page.setViewportSize({ width, height: 850 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/?world=asoiaf');
    const book = page.locator('#volume'),
      picker = page.locator('#checkpoint'),
      search = page.locator('#search'),
      map = page.locator('#map');
    await expect(search).toBeEnabled();
    for (const [volume, section, form] of [
      ['a-storm-of-swords', 'chapter-56', ''],
      ['a-storm-of-swords', 'chapter-57', 'citadel'],
      ['a-dance-with-dragons', 'start', 'citadel'],
      ['a-dance-with-dragons', 'chapter-2', 'terraces'],
      ['a-storm-of-swords', 'chapter-56', ''],
    ]) {
      if ((await book.inputValue()) !== volume) await book.selectOption(volume);
      await expect(search).toBeEnabled();
      if ((await picker.inputValue()) !== section) await picker.selectOption(section);
      await expect(search).toBeEnabled();
      await open(page, 'Meereen');
      if (section === 'chapter-57') await capture(page, 'port-region');
      await open(page, 'Meereen');
      await expect(map).toHaveAttribute('data-view', 'terrain');
      if (form) {
        await expect(map).toHaveAttribute('data-approach', form);
        await expect(page.locator('#reading-note')).toContainText(
          form === 'citadel' ? 'A Storm of Swords' : 'A Dance with Dragons',
        );
      } else {
        await expect(map).not.toHaveAttribute('data-approach');
        await expect(page.locator('#map-note')).not.toContainText(/pyramid|terraces|wall/i);
      }
      await capture(page, 'port-' + (form || 'early'));
    }
    expect(errors).toEqual([]);
  });

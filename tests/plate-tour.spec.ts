import { test, expect } from '@playwright/test';
import { library } from '../series/malazan/library.ts';
import { platesByBook } from '../series/malazan/plate-index.ts';

const names = [
  ['Eryn River', 'River Foss'],
  ['Ehrlitan Sea', 'Sekala River', 'Rhegh Forest'],
  ['Rhivi Trail', 'South Gate'],
  ['Great Fenn Range', 'Fool’s River', 'Pan’arak Oasis'],
  ['The Reach', 'Creeper Canal'],
  ['Forest Fenn', 'Monkan', 'Riverwalk (N)'],
  ['Saltsong’s Reach'],
  ['Tender Island', 'Coral Bay'],
  ['The Reach'],
  ['Ses Mountains'],
];

for (const width of [1440, 680])
  test('one sourced lookup per opening sheet at ' + width, async ({ page }) => {
    test.setTimeout(110_000);
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (/Shader Error|WebGLProgram|GL_INVALID|VALIDATE_STATUS/.test(m.text())) errors.push(m.text());
    });
    await page.setViewportSize({ width, height: 870 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const search = page.locator('#search'),
      map = page.locator('#map');
    for (const [i, book] of library.entries()) {
      if (i) await page.selectOption('#volume', book.id);
      await expect(search).toBeEnabled();
      await expect(page.locator('#checkpoint')).toHaveValue('start');
      expect(names[i]).toHaveLength(platesByBook[i].length);
      for (const [j, plate] of platesByBook[i].entries()) {
        const value = names[i][j];
        await search.fill(value);
        await page.locator('#entries').getByText(value, { exact: true }).first().click({ timeout: 4000 });
        await expect(page.locator('#details')).toContainText(plate.reference);
        if (value === 'Pan’arak Oasis') {
          await expect(map).toHaveAttribute('data-view', 'world');
          await expect(page.locator('#details')).toContainText('unresolved');
        } else {
          await expect(map).toHaveAttribute('data-view', 'terrain');
          await expect(page.locator('#map-title')).toHaveText(value);
        }
        if (process.env.ATLAS_CAPTURE_PLATES)
          await page.screenshot({
            path: '.review/goal3/tour/' + width + '-' + (i + 1) + '.' + (j + 1) + '.png',
          });
        expect(errors).toEqual([]);
        if (value !== 'Pan’arak Oasis') await page.locator('#overview').click();
        await expect(map).toHaveAttribute('data-view', 'world');
      }
    }
  });

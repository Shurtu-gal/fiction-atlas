import { expect, test } from '@playwright/test';

const regions = {
  inheritance: ['Eoam', 'Hedarth', 'Surda'],
  'middle-earth': ['Tolfalas', 'Ethir Anduin', 'Cair Andros'],
  asoiaf: ['The Wall', 'Castle Black', 'Eastwatch by the Sea', 'Yronwood', 'The Eyrie'],
};
for (const width of [1280, 680]) {
  test('plate corrections at the opening checkpoint · ' + width, async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width, height: 850 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const errors: string[] = [],
      laterRequests: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('request', (r) => {
      if (r.url().includes('/checkpoints/') && !r.url().endsWith('/start.json')) laterRequests.push(r.url());
    });
    for (const [id, locations] of Object.entries(regions)) {
      const capture = async (name: string) => {
        if (process.env.ATLAS_TOUR) {
          await page.waitForTimeout(240);
          await page.screenshot({
            path: '.review/' + process.env.ATLAS_TOUR + '/' + id + '/' + width + '-' + name + '.png',
          });
        }
      };
      await page.goto('/?world=' + id);
      const map = page.locator('#map'),
        search = page.locator('#search');
      await expect(search).toBeEnabled();
      await expect(page.locator('#checkpoint')).toHaveValue('start');
      await capture('opening');
      for (const name of locations) {
        const visit = async () => {
          await search.fill(name);
          await page.locator('#entries').getByText(name, { exact: true }).first().click();
        };
        await visit();
        await expect(page.locator('#map-title')).toHaveText(name);
        await expect(map).toHaveAttribute('data-view', 'region');
        await capture(name + '-region');
        if (['Eoam', 'Castle Black', 'Eastwatch by the Sea', 'Yronwood', 'The Eyrie'].includes(name)) {
          await visit();
          await expect(map).toHaveAttribute('data-view', 'terrain');
          await expect(map).not.toHaveAttribute('data-approach');
          if (name === 'Eoam') await expect(page.locator('#map-note')).toContainText('uncertain');
          if (name === 'The Eyrie')
            await expect(page.locator('body')).not.toContainText('Seven narrow white towers');
          await capture(name + '-terrain');
        }
        await page.locator('#overview').click();
        await expect(map).toHaveAttribute('data-view', 'world');
      }
    }
    expect(errors).toEqual([]);
    expect(laterRequests).toEqual([]);
  });
}

import { test, expect } from '@playwright/test';

for (const width of [1280, 680])
  test('city plans respect era, local placement and rewind at ' + width, async ({ page }) => {
    test.setTimeout(65000);
    await page.setViewportSize({ width, height: 870 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (/Shader Error|WebGLProgram|GL_INVALID|VALIDATE_STATUS/.test(m.text())) errors.push(m.text());
    });
    await page.goto('/');
    const map = page.locator('#map'),
      plans = page.locator('#plans'),
      list = page.locator('#entries');
    const capture = async (id: string) => {
      if (process.env.ATLAS_CAPTURE_PLATES) {
        await page.waitForTimeout(350);
        await page.screenshot({ path: '.review/goal3/plans/' + width + '-' + id + '.png' });
      }
    };
    const open = async (name: string, id: string, kind = 'terrain') => {
      await list.getByText(name, { exact: true }).first().click();
      await expect(map).toHaveAttribute('data-panel', id);
      await expect(map).toHaveAttribute('data-view', kind);
      await expect
        .poll(async () => Number(await map.getAttribute('data-city-vertices')))
        .toBeGreaterThan(5000);
    };
    await plans.click();
    await expect(list).not.toContainText('Kharkanas');
    await capture('catalogue');
    await open('Li Heng', 'li-heng');
    await expect(page.locator('#reading-note')).toContainText('Prequel era');
    await capture('li-heng');
    await page.locator('#overview').click();
    await plans.click();
    await open('Coral', 'coral');
    await expect(page.locator('#reading-note')).toContainText('Earlier');
    const old = await map.getAttribute('data-city-vertices');
    await capture('coral-early');
    await page.selectOption('#volume', 'toll-the-hounds');
    await plans.click();
    await open('Coral', 'coral');
    await expect(page.locator('#reading-note')).toContainText('Toll the Hounds');
    expect(await map.getAttribute('data-city-vertices')).not.toEqual(old);
    await capture('coral-later');
    await page.selectOption('#checkpoint', 'chapter-7');
    await plans.click();
    await expect(list).not.toContainText('Kharkanas');
    await page.selectOption('#checkpoint', 'chapter-8');
    await page.locator('#search').click();
    await expect(list.getByText('Local insets', { exact: true })).toBeVisible();
    await expect(list.getByText('Kharkanas', { exact: true }).first().locator('..')).toContainText(
      'Local inset',
    );
    await page.locator('#close-search').click();
    await plans.click();
    await open('Kharkanas', 'kharkanas', 'inset');
    await expect(page.locator('#map-note')).toContainText('World position unresolved');
    await capture('kharkanas');
    await page.selectOption('#volume', 'gardens-of-the-moon');
    await expect(map).toHaveAttribute('data-view', 'world');
    await expect(map).not.toHaveAttribute('data-city-vertices');
    await page.fill('#search', 'Kharkanas');
    await expect(list).not.toContainText('Kharkanas');
    await page.locator('#close-search').click();
    await plans.click();
    await open('Coral', 'coral');
    expect(await map.getAttribute('data-city-vertices')).toEqual(old);
    await page.selectOption('#checkpoint', 'chapter-1');
    await plans.click();
    await open('Unta', 'unta');
    const estate = await map.getAttribute('data-city-vertices');
    const note = page.locator('#map-note');
    await expect(note).toContainText('walled estates');
    await expect(page.locator('#reading-note')).toContainText('Chapter 1');
    await capture('unta-estates');
    await page.selectOption('#volume', 'deadhouse-gates');
    await page.selectOption('#checkpoint', 'prologue');
    await plans.click();
    await open('Unta', 'unta');
    await expect(note).toContainText('Painted spires');
    expect(await map.getAttribute('data-city-vertices')).not.toEqual(estate);
    await expect(page.locator('#reading-note')).toContainText('Prologue');
    await capture('unta-skyline');
    await page.selectOption('#checkpoint', 'start');
    await plans.click();
    await open('Unta', 'unta');
    await expect(note).toContainText('walled estates');
    expect(await map.getAttribute('data-city-vertices')).toEqual(estate);
    expect(errors).toEqual([]);
  });

import { test, expect } from '@playwright/test';

test('the harbour and gatehouse have compiled surfaces and their own frames', async ({ page }) => {
  const failures: string[] = [];
  page.on('pageerror', (e) => failures.push(e.message));
  page.on('console', (message) => {
    if (/Shader Error|WebGLProgram|GL_INVALID|VALIDATE_STATUS/.test(message.text()))
      failures.push(message.text());
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const map = page.locator('#map');
  for (const [book, name, id] of [
    ['gardens-of-the-moon', 'Genabaris', 'genabaris'],
    ['memories-of-ice', 'South Gate', 'capustan'],
  ]) {
    if ((await page.inputValue('#volume')) !== book) await page.selectOption('#volume', book);
    await page.fill('#search', name);
    await page.locator('#entries').getByText(name, { exact: true }).first().click();
    if (id === 'genabaris') await page.locator('[data-map-panel="genabaris"]').click();
    await expect(map).toHaveAttribute('data-panel', id);
    await expect(map).toHaveAttribute('data-view', 'terrain');
    await expect.poll(async () => Number(await map.getAttribute('data-city-vertices'))).toBeGreaterThan(5000);
    await map.locator('canvas').screenshot();
    expect(failures).toEqual([]);
    await page.locator('#overview').click();
  }
});

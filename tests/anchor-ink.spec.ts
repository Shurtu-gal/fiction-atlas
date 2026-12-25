import { expect, test } from '@playwright/test';

for (const [width, height] of [
  [390, 844],
  [680, 870],
  [1440, 920],
]) {
  test('city dots and leaders clear the printed overview at ' + width + 'px', async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    // Nearby pins can be less than a word-height apart. Retain their
    // captions instead of removing a principal city to free up space.
    for (const id of ['genabackis', 'darujhistan', 'pale', 'genabaris', 'capustan']) {
      await expect(page.locator('[data-map-panel="' + id + '"] .anchor-text')).toBeVisible({ timeout: 2000 });
    }
    await page.locator('#clouds').click();
    await page.locator('#volume').selectOption('deadhouse-gates');
    await expect(page.locator('#search')).toBeEnabled();
    await expect(page.locator('#map')).toHaveAttribute('data-clouds', 'on');
    for (const id of ['seven-cities', 'yghatan', 'ehrlitan', 'aren']) {
      const button = page.locator('[data-map-panel="' + id + '"]');
      await expect(button.locator('.anchor-text')).toBeVisible();
      if (id !== 'seven-cities') await expect(button.locator('.anchor-dot')).toBeVisible();
    }

    const conflicts = await page.locator('#labels').evaluate((root) => {
      const words = [...root.querySelectorAll('.anchor-text, textPath')]
        .map((el) => ({ el, box: el.getBoundingClientRect() }))
        .filter(({ box }) => box.width && box.height);
      const hits: string[] = [];
      for (const dot of root.querySelectorAll('.anchor-dot')) {
        // A displaced button's layout box no longer contains its translated dot.
        const box = dot.getBoundingClientRect();
        if (!box.width || !box.height) continue;
        const x = box.left + box.width / 2,
          y = box.top + box.height / 2;
        for (const { el, box: word } of words) {
          if (dot.parentElement === el.parentElement) continue;
          const dx = Math.max(0, word.left - x, x - word.right);
          const dy = Math.max(0, word.top - y, y - word.bottom);
          // Account for the gold outer ring and two pixels of text outline.
          if (Math.hypot(dx, dy) < box.width / 2 + 4) {
            hits.push(dot.parentElement!.textContent + ' dot over ' + el.textContent);
          }
        }
      }
      for (const stem of root.querySelectorAll<HTMLElement>('.geographic-stem:not([hidden])')) {
        const rotation = new DOMMatrix(getComputedStyle(stem).transform);
        const x = parseFloat(stem.style.left),
          y = parseFloat(stem.style.top);
        const length = parseFloat(stem.style.width);
        for (let s = 0; s < length; s++) {
          const px = x + s * rotation.a,
            py = y + s * rotation.b;
          const word = words.find(
            ({ box }) => px > box.left && px < box.right && py > box.top && py < box.bottom,
          );
          if (word) {
            hits.push('Leader crosses ' + word.el.textContent);
            break;
          }
        }
      }
      return hits;
    });
    expect(conflicts).toEqual([]);
  });
}

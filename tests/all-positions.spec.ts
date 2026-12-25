import { checkpointsFor, type Reading } from '../engine/reading/reading.ts';
import { fileFor } from '../series/malazan/checkpoints.ts';
import { expect, test } from '@playwright/test';
import { library } from '../series/malazan/library.ts';
import type { Snapshot } from '../engine/series/atlas-types.ts';

// Exercise the real selector, delivery path, renderer, search and cards for
// every book position. Alternate widths to keep the large pass affordable.
for (const [index, volume] of library.entries())
  test('checkpoint isolation · ' + volume.title, async ({ page }) => {
    test.setTimeout(160000);
    await page.setViewportSize(index % 2 ? { width: 680, height: 870 } : { width: 1440, height: 920 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const requested: string[] = [],
      errors: string[] = [];
    const expected: string[] = [];
    page.on('request', (r) => {
      const url = new URL(r.url());
      if (url.pathname.startsWith('/checkpoints/')) requested.push(url.pathname.slice(1));
    });
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript((id) => localStorage.setItem('fiction-atlas:malazan:volume', id), volume.id);
    const steps = checkpointsFor(volume);
    const cleared = new Set<string>();
    const matches = new Set<string>();
    for (const [n, step] of steps.entries()) {
      const path = fileFor(volume, step.id);
      const arrived = page.waitForResponse((r) => new URL(r.url()).pathname === '/' + path);
      if (!n) await page.goto('/');
      else await page.locator('#checkpoint').selectOption(step.id);
      expected.push(path);
      const state = (await (await arrived).json()) as Snapshot & { reading: Reading };
      expect(state.reading.volume).toBe(volume.id);
      expect(state.checkpoint).toBe(step.id);
      expect(requested).toEqual(expected);
      await expect(page.locator('#search')).toBeEnabled();
      await expect(page.locator('#details')).toBeEmpty();
      await expect(page.locator('#search')).toHaveValue('');
      await expect(page.locator('#map')).toHaveAttribute('data-view', 'world');
      const ids = await page
        .locator('.active-story[data-map-panel]')
        .evaluateAll((els) => els.map((e) => e.getAttribute('data-map-panel')).sort());
      const insets = state.panels.filter((p) => !p.anchor && p.terrain.length && !ids.includes(p.id));
      for (const inset of insets) {
        expect(inset.terrain.every((t) => t.source && t.after)).toBe(true);
        expect(state.entries.some((e) => e.area === inset.id || e.plot?.panel === inset.id)).toBe(true);
      }
      expect(ids).toEqual(
        state.panels
          .filter((p) => !insets.includes(p))
          .map((p) => p.id)
          .sort(),
      );
      if (!n) {
        expect(state.entries).toHaveLength(0);
        await page.locator('#clouds').click();
        continue;
      }
      cleared.add(step.id);
      expect(state.reading.scenes.every((s) => cleared.has(s.section))).toBe(true);
      expect(
        state.entries.every((e) =>
          e.references.every(
            (r) =>
              cleared.has(r.after) && (r.source.volume === volume.id || (index === 0 && !r.source.volume)),
          ),
        ),
      ).toBe(true);
      expect(state.entries.length).toBeGreaterThan(0);
      const found =
        state.entries.find((e) => e.kind === 'character' && e.references.some((r) => r.after === step.id)) ??
        state.entries.find((e) => e.references.some((r) => r.after === step.id)) ??
        state.entries[0];
      await page.locator('#search').fill(found.name);
      await page.locator('#entries').getByText(found.name, { exact: true }).first().click({ timeout: 4000 });
      await expect(page.locator('#details h3')).toHaveText(found.name);
      await expect(page.locator('#details .citation').first()).toContainText(volume.title);
      matches.add(found.name);
    }
    await page.locator('#checkpoint').selectOption('start');
    expected.push(fileFor(volume, 'start'));
    await expect(page.locator('#search')).toBeEnabled();
    await expect(page.locator('#details')).toBeEmpty();
    await expect(page.locator('.active-story,[data-map-marker],[data-sightline]')).toHaveCount(0);
    await page.locator('#search').fill([...matches].at(-1)!);
    await expect(page.locator('#entries .key.character,#entries .key.army,#entries .key.route')).toHaveCount(
      0,
    );
    expect(requested).toEqual(expected);
    expect(errors).toEqual([]);
  });

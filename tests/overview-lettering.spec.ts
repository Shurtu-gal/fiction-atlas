import { expect, test } from '@playwright/test';

test('an established overview city keeps its caption on a later book’s opening maps', async ({ page }) => {
  await page.setViewportSize({ width: 680, height: 850 });
  await page.goto('/?world=asoiaf');
  const search = page.locator('#search');
  const landing = page.locator('[data-map-panel="kings-landing"]');
  await expect(search).toBeEnabled();
  await expect(landing.locator('.anchor-text')).toBeVisible();

  await page.locator('#volume').selectOption('a-dance-with-dragons');
  await page.locator('#checkpoint').selectOption('epilogue');
  await expect(search).toBeEnabled();
  await expect(landing).not.toHaveClass(/\bcharted\b/);
  await expect(landing.locator('.anchor-text')).toBeVisible();
  await landing.click();
  await expect(page.locator('#map')).toHaveAttribute('data-panel', 'kings-landing');
});

for (const width of [680, 1280]) {
  test(`minor story sites gain captions as the reader zooms in at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 850 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/?world=middle-earth');
    const search = page.locator('#search');
    const checkpoint = page.locator('#checkpoint');
    const halifirien = page.locator('[data-map-panel="halifirien"]');
    const caption = halifirien.locator('.anchor-text');
    await expect(search).toBeEnabled();
    await page.locator('#volume').selectOption('return-of-the-king');
    await checkpoint.selectOption('appendix-f');
    await expect(search).toBeEnabled();
    await expect(page.locator('[data-map-panel="minas-tirith"] .anchor-text')).toBeVisible();
    await expect(halifirien).toBeVisible();
    await expect(caption).toBeHidden();

    await page.locator('#zoom-in').click();
    await page.locator('#zoom-in').click();
    await expect(caption).toBeVisible();
    await page.locator('#overview').click();
    await expect(caption).toBeHidden();

    await search.fill('Halifirien');
    await page.locator('#entries').getByText('Halifirien', { exact: true }).first().click();
    await expect(page.locator('#map')).toHaveAttribute('data-panel', 'halifirien');
    await expect(caption).toBeVisible();

    await checkpoint.selectOption('start');
    await expect(search).toBeEnabled();
    await expect(halifirien).toHaveCount(0);
    await search.fill('Halifirien');
    await expect(page.locator('#entries').getByText('Halifirien', { exact: true })).toHaveCount(0);
  });
}

for (const width of [680, 1280]) {
  test('selected lake and island names leave the feature visible at '+width+'px',async({page})=>{
    await page.setViewportSize({ width, height:850 });
    await page.emulateMedia({ reducedMotion:'reduce' });
    for(const [world,id,name] of [
      ['inheritance','nia','Nía'],['asoiaf','isle-of-faces','Isle of Faces'],['asoiaf','gods-eye','Gods Eye'],
    ]){
      await page.goto('/?world='+world);
      const search=page.locator('#search');
      await expect(search).toBeEnabled();
      await search.fill(name);
      await page.locator('#entries').getByText(name,{exact:true}).first().click();
      const caption=page.locator('[data-map-panel="'+id+'"].focused');
      await expect(caption).toBeVisible();
      const box=(await caption.boundingBox())!;
      const dx=Math.max(0,box.x-width/2,width/2-box.x-box.width);
      const dy=Math.max(0,box.y-425,425-box.y-box.height);
      expect(Math.hypot(dx,dy),id).toBeGreaterThan(38);
      await expect(page.locator('.geographic-stem:visible').first()).toBeVisible();
    }
  });
}

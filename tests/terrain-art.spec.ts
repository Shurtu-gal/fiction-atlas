import {test,expect} from '@playwright/test';
test('neutral ground textures remain local and follow the close view',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  const maps=new Set<string>();
  page.on('request',r=>{
    const url=new URL(r.url());
    if(/(aerial_grass_rock|forest_ground_04)_.*jpg$/.test(url.pathname))maps.add(url.pathname);
  });
  await page.goto('/');
  await expect(page.locator('#search')).toBeEnabled();
  expect(maps.size).toBe(0);
  await page.locator('#search').fill('Greenwater Lake');
  await page.locator('#entries').getByText('Greenwater Lake',{exact:true}).first().click();
  await expect.poll(()=>maps.size).toBe(4);
  await page.locator('#overview').click();
  await expect(page.locator('#map')).toHaveAttribute('data-view','world');
  await page.locator('#checkpoint').selectOption('chapter-5');
  await page.locator('#search').fill('Maiten River bridge');
  await page.locator('#entries').getByText('Maiten River bridge',{exact:true}).first().click();
  await expect(page.locator('#map')).toHaveAttribute('data-lake-detail','darujhistan');
  await expect(page.locator('#map [data-map-marker="maiten-bridge"]')).toBeVisible();
  await page.locator('#checkpoint').selectOption('start');
  await expect(page.locator('[data-map-marker="maiten-bridge"]')).toHaveCount(0);
  await expect(page.locator('#map canvas')).toHaveCount(1);
  expect(maps.size).toBe(4);
});

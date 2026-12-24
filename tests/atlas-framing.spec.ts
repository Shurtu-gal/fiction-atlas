import {expect,test} from '@playwright/test';

for(const width of [1280,680])test('search shows the surrounding country before an approach · '+width,async({page})=>{
  await page.setViewportSize({width,height:850});
  await page.emulateMedia({reducedMotion:'reduce'});
  for(const [world,place] of [['middle-earth','Stock'],['asoiaf','Riverrun'],['inheritance','Carvahall']]){
    await page.goto('/?world='+world);
    const map=page.locator('#map'),search=page.locator('#search');
    await expect(search).toBeEnabled();
    await page.locator('#checkpoint').selectOption({index:1});
    await expect(search).toBeEnabled();
    const distance=async()=>Number(await map.getAttribute('data-distance'));
    await expect.poll(distance).toBeGreaterThan(500);
    const overview=await distance();
    const select=async()=>{
      await search.fill(place);
      await page.locator('#entries').getByText(place,{exact:true}).first().click();
    };
    await select();
    await expect(map).toHaveAttribute('data-view','region');
    await expect.poll(distance).toBeLessThan(overview*.75);
    const region=await distance();
    // At a 36-degree field of view the short axis must span the country
    // around the local sheet, even in a narrow reading window.
    expect(region*2*Math.tan(Math.PI/10)*Math.min(1,width/850),world).toBeGreaterThan(78);
    if(place==='Stock')await expect(page.locator('[data-standing-road="shire-causeway"]')).toBeVisible();
    await select();
    await expect(map).toHaveAttribute('data-view','terrain');
    await expect.poll(distance).toBeLessThan(region*.4);
    await page.locator('#overview').click();
    await expect(map).toHaveAttribute('data-view','world');
    await expect.poll(distance).toBeCloseTo(overview,2);
  }
});

import {expect,test,type Page} from '@playwright/test';

async function open(page:Page, name:string){
  await page.locator('#search').fill(name);
  await page.locator('#entries').getByText(name,{exact:true}).first().click();
}
async function capture(page:Page,tag:string){
  if (!process.env.ATLAS_TOUR) return;
  await page.waitForTimeout(400);
  await page.screenshot({path:'.review/'+process.env.ATLAS_TOUR+'/'+page.viewportSize()!.width+'-'+tag+'.png'});
}
for(const width of [1280,680]){
  test('a printed city replaces the regional fallback only after the correct map · '+width,async({page})=>{
    test.setTimeout(48000);
    const errors:string[]=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.setViewportSize({width,height:850});
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.goto('/?world=asoiaf');
    const volume=page.locator('#volume'), search=page.locator('#search'), plans=page.locator('#plans');
    const list=page.locator('#entries'),map=page.locator('#map'),note=page.locator('#reading-note');
    await expect(search).toBeEnabled();
    await expect(plans).toBeHidden();
    await search.fill('Dragonpit');
    await expect(list).not.toContainText('Dragonpit');
    await open(page,'King’s Landing');
    await open(page,'King’s Landing');
    await expect(map).toHaveAttribute('data-view','terrain');
    await capture(page,'earlier-capital');
    await volume.selectOption('a-clash-of-kings');
    await expect(plans).toBeVisible();
    await open(page,'King’s Landing');
    await expect(plans).toHaveText('Explore city');
    await plans.click();
    await expect(map).toHaveAttribute('data-view','terrain');
    await expect(note).toContainText('A Clash of Kings');
    await capture(page,'printed-capital');
    for(const name of ['The Red Keep','River Gate (Mud Gate)','River Row']){
      await open(page,name);
      await expect(page.locator('#details')).toContainText('A Clash of Kings');
      await capture(page,name.split(' ').join('-'));
    }
    await volume.selectOption('a-storm-of-swords');
    await expect(search).toBeEnabled();
    await open(page,'Dragonpit');
    await expect(page.locator('#details')).toContainText('A Clash of Kings');
    let release!:()=>void;
    const held=new Promise<void>(r=>release=r);
    await page.route('**/a-game-of-thrones/start.json',async route=>{await held;await route.continue()});
    await volume.selectOption('a-game-of-thrones');
    try{
      await expect(search).toBeDisabled();
      await expect(page.locator('#details')).toBeHidden();
      await expect(plans).toBeHidden();
      await expect(map).not.toHaveAttribute('data-feature','dragonpit');
      await expect(list).not.toContainText('Dragonpit');
    } finally {release()}
    await expect(search).toBeEnabled();
    await search.fill('Dragonpit');
    await expect(list).not.toContainText('Dragonpit');
    await expect(plans).toBeHidden();
    expect(errors).toEqual([]);
  });
}

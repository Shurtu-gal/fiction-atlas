import {test,expect} from '@playwright/test';
import {read} from '../importer/files.ts';
import type {Review} from '../importer/model.ts';
import {resolve,sep} from 'node:path';

const tour=process.env.ATLAS_TOUR;
const filters=process.env.ATLAS_SETTLEMENTS?.split(',');
const saved=process.env.ATLAS_SAVED;
for(const id of ['inheritance','middle-earth','asoiaf'])for(const width of [1280,680]){
  test('every printed town · '+id+' · '+width,async({page})=>{
    test.skip(!tour,'Local visual survey');
    test.setTimeout(320_000);
    if(saved){
      const dir=resolve('.review',saved);
      await page.route('**/*',async route=>{
        const url=new URL(route.request().url());
        const path=resolve(dir,url.pathname==='/'?'index.html':url.pathname.slice(1));
        if(url.hostname!=='127.0.0.1'||!path.startsWith(dir+sep))return route.abort();
        await route.fulfill({path});
      });
    }
    const series=read<Review>('series/'+id+'/review.json');
    const errors:string[]=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error' && /WebGL|THREE|shader/i.test(m.text()))errors.push(m.text())});
    await page.setViewportSize({width,height:850});
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.goto('/?world='+id);
    const search=page.locator('#search'),map=page.locator('#map');
    const book=series.volumes.at(-1)!;
    await expect(search).toBeEnabled();
    await page.locator('#volume').selectOption(book.id);
    await expect(search).toBeEnabled();
    await page.locator('#checkpoint').selectOption(book.sections.at(-1)!.id);
    await expect(search).toBeEnabled();
    const capture=async(name:string)=>{
      await page.waitForTimeout(180);
      await page.screenshot({path:'.review/'+tour+'/'+id+'/'+width+'-'+name+'.png'});
    };
    await capture('world');
    for(const place of series.places.filter(p=>p.kind==='city' && (!filters||filters.includes(p.id)))){
      await test.step(place.name,async()=>{
        const open=async()=>{
          await search.fill(place.name);
          await page.locator('#entries').getByText(place.name,{exact:true}).first().click();
        };
        await open();
        await expect(map).toHaveAttribute('data-view','region');
        if(filters)await capture(place.id+'-region');
        await open();
        await expect(map).toHaveAttribute('data-view','terrain');
        await expect(map).toHaveAttribute('data-panel',place.id);
        await capture(place.id);
        await page.locator('#overview').click();
        await expect(map).toHaveAttribute('data-view','world');
      });
    }
    expect(errors).toEqual([]);
  });
}

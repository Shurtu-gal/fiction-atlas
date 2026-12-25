// Test a real copy outside the repository and open it with all network requests disabled.
const {chromium}=require('playwright');
const fs=require('node:fs/promises');
const {pathToFileURL}=require('node:url');
const {join, resolve}=require('node:path');
const {tmpdir}=require('node:os');
const assert=require('node:assert/strict');
async function verify(){
  const copy=await fs.mkdtemp(join(tmpdir(),'atlas-copy-'));
  let browser;
  try {
    await fs.cp(resolve('research'),copy,{recursive:true});
    browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',headless:true});
    const p=await browser.newPage({offline:true});
    const errors=[];
    p.setDefaultTimeout(5500);
    p.on('request',req=>{if(!req.url().startsWith('file:'))errors.push(req.url())});
    p.on('pageerror',e=>errors.push(e.message));
    p.on('requestfailed',r=>errors.push(r.url()));
    await p.goto(pathToFileURL(join(copy,'index.html')).href);
    assert(await p.locator('main').isHidden());
    await p.click('#enter');
    const files=await p.evaluate(async()=>{
      const images=window.ARCHIVE.records.filter(r=>r.image);
      for(const r of images){
        let im=new Image(); im.src=r.image;
        try{await im.decode()}catch{throw Error(r.image)}
      }
      const ids=new Set(window.ARCHIVE.records.map(r=>r.id));
      for(const r of window.ARCHIVE.records)for(const k of r.links||[])if(!ids.has(k))throw Error(k);
      return images.length;
    });
    for (const width of [1280,680,380]){
      await p.setViewportSize({width,height:850});
      await p.click('#reset');
      await p.check('#images');
      assert(await p.locator('.card').count()>=2);
      await p.locator('.card footer button').nth(0).click();
      await p.locator('.card footer button').nth(1).click();
      await p.click('#compare');
      assert.equal(await p.locator('.duo article').count(),2);
      assert(await p.locator('#viewer').evaluate(n=>n.scrollWidth<=n.clientWidth+1));
      await p.keyboard.press('Escape');
      await p.locator('#tray button').first().click();
      await p.locator('#tray button').first().click();
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      if(process.env.CAPTURE)await p.screenshot({path:join(process.env.CAPTURE,'catalogue-'+width+'.png')});
    }
    for(const [k,q] of [['malazan','Darujhistan'],['inheritance','Ellesmera'],['middle-earth','Rivendell'],['asoiaf','Winterfell']]){
      await p.click('#reset');
      await p.selectOption('#series',k);
      await p.fill('#q',q);
      await p.locator('.card > button').first().click();
      assert(await p.locator('#viewer').isVisible());
      await p.keyboard.press('Escape');
    }
    await p.click('#coverage');
    assert.equal(await p.locator('#content article').count(),4);
    await p.keyboard.press('Escape');
    await p.click('#lock');
    assert(await p.locator('main').isHidden());
    assert.deepEqual(errors,[]);
    console.log('Copied archive works offline at 3 widths. Verified four series, comparison, privacy screen and '+files+' image decodes.');
  }finally{
    await browser?.close();
    await fs.rm(copy,{recursive:true,force:true});
  }
}
verify().catch(e=>{console.error(e);process.exitCode=1});

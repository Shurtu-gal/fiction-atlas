// Local dev reader only. Capture a new immutable run, then validate it against an earlier one.
// node scripts/scene-study.mjs capture p2-start 4262
// node scripts/scene-study.mjs capture p2-final 4263 p2-start  (reuse close camera heights)
// node scripts/scene-study.mjs compare p2-start p2-final
// node scripts/scene-study.mjs contrasts p2-biomes 4263
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { areas } from './base-map-frames.mjs';

const subjects = {
  malazan: ['Lake Azur', 690, 218],
  inheritance: ['Kirtan', 634, 116],
  'middle-earth': ['Bruinen', 487, 152],
  asoiaf: ['Wolfswood', 139, 136],
};
const contrasts = {
  malazan: [
    ['seven-cities', 460, 108],
    ['lake-azur', 690, 218],
  ],
  inheritance: [
    ['hadarac', 617, 252],
    ['beors', 681, 408],
    ['spine', 196, 156],
    ['kirtan', 634, 116],
  ],
  'middle-earth': [
    ['bruinen', 487, 152],
    ['meadow', 438, 365],
    ['mordor', 674, 394],
  ],
  asoiaf: [
    ['winter', 154, 27],
    ['jade-sea', 790, 506],
    ['wolfswood', 139, 136],
  ],
};
function folder(name) {
  assert(/^[a-z0-9][a-z0-9-]*$/.test(name), 'Use a new review name with letters, digits or hyphens');
  return resolve('.review', name);
}
export function matchFrames(before, after) {
  assert(before.length && before.length === after.length, 'Missing frames');
  for (const frames of [before, after]) {
    assert.equal(new Set(frames.map((f) => f.name)).size, frames.length, 'Duplicate frame name');
  }
  return before.map((a) => {
    const b = after.find((v) => v.name === a.name);
    assert(b, 'Missing ' + a.name);
    for (const field of ['world', 'book', 'checkpoint', 'width', 'height', 'dpr', 'pose', 'layers']) {
      assert.notEqual(a[field], undefined, field);
      assert.deepEqual(a[field], b[field], a.name + ' ' + field);
    }
    return [a, b];
  });
}

async function capture(run, port, study = false, reference) {
  const dir = folder(run),
    frames = [];
  const heights = new Map(
    reference
      ? JSON.parse(readFileSync(folder(reference) + '/frames.json', 'utf8')).map((f) => [f.name, f.pose.y])
      : [],
  );
  assert(/^\d+$/.test(port));
  mkdirSync(resolve('.review'), { recursive: true });
  mkdirSync(dir);
  const { chromium } = await import('playwright');
  const browser = await chromium.launch({
    channel: process.env.FICTION_ATLAS_BROWSER_CHANNEL || 'chrome',
    args: ['--enable-precise-memory-info'],
  });
  try {
    for (const world of Object.keys(areas))
      for (const width of study ? [1280] : [1280, 680]) {
        const [place, x, z] = subjects[world],
          height = 800;
        const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' });
        const errors = [];
        page.on('pageerror', (error) => errors.push(error.message));
        page.on('console', (m) => {
          if (m.type() === 'error') errors.push(m.text().slice(0, 2000));
        });
        await page.routeWebSocket(/.*/, () => {});
        // Wait for the last decoded scan and a subsequent GPU submission.
        // A fixed number of milliseconds can capture a first-load fallback.
        await page.addInitScript(() => {
          const decode = window.createImageBitmap;
          window.decoding = 0;
          window.createImageBitmap = function (...args) {
            window.decoding++;
            return decode.apply(window, args).finally(() => {
              window.decoding--;
            });
          };
        });
        // Observe the actual reader, including its default framing and chapter. The
        // layer mask runs after visibility updates, before both shadow and colour.
        await page.route('**/engine/renderer/world-map.ts*', async (route) => {
          const response = await route.fetch();
          await route.fulfill({
            response,
            body:
              (await response.text()) +
              `
          const drawFrame=WorldMap.prototype.draw;
          WorldMap.prototype.draw=function(t){
            if(window.readerMap!==this){
              window.readerMap=this;
              const renderer=this.renderer, render=renderer.render.bind(renderer);
              renderer.render=(scene,camera)=>{
                if(!window.physical)return render(scene,camera);
                const hidden=[];
                const hide=o=>{if(o?.visible){hidden.push(o);o.visible=false}};
                [this.anchorShapes,this.journeyLayer,this.mobileLayer,this.clouds.mesh].forEach(hide);
                // On the nested lake sheet the town and garden are siblings.
                for(const patch of [this.regional,this.regional?.lake]){
                  if(!patch)continue;
                  for(const obj of patch.details.children){
                    if(/woodland|canopy|vegetation|grass/i.test(obj.name))continue;
                    if(obj.name==='Illustrated settlement'){
                      obj.children.filter(c=>!/vegetation|woodland|ground paths/i.test(c.name)).forEach(hide);
                    }else hide(obj);
                  }
                }
                try{return render(scene,camera)}finally{hidden.forEach(o=>o.visible=true)}
              };
            }
            return drawFrame.call(this,t);
          };`,
          });
        });
        await page.goto('http://127.0.0.1:' + port + '/?world=' + world);
        await page
          .locator('#search:enabled')
          .waitFor({ timeout: 18000 })
          .catch((e) => {
            throw Error(errors.join('\n') || e.message);
          });
        await page.evaluate(() => document.fonts.ready);
        await page.waitForFunction(() => window.readerMap?.snapshot, null, { timeout: 8000 });
        assert.equal(await page.inputValue('#library'), world);
        async function snap(stage, settle = 120) {
          await page.waitForTimeout(settle);
          if (study || stage === 'close' || stage === 'search') {
            await page.waitForLoadState('networkidle');
            await page.waitForFunction(() => window.decoding === 0);
          }
          const name = [world, stage, width].join('-');
          // Changes in relief move the camera target vertically. Re-render at
          // the saved height only for approaches. Never reframe the opening.
          const targetY = stage === 'close' || stage === 'search' ? heights.get(name) : undefined;
          const data = await page.evaluate(async (targetY) => {
            const m = window.readerMap;
            const naturalY = m.pose.y;
            if (Number.isFinite(targetY)) m.pose = { ...m.pose, y: targetY };
            const start = performance.now();
            m.queue();
            await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
            const info = m.renderer.info;
            const { x, y, z, distance, yaw } = m.pose;
            return {
              book: document.querySelector('#volume').value,
              checkpoint: document.querySelector('#checkpoint').value,
              pose: {
                x,
                y,
                z,
                distance,
                yaw,
                pitch: m.renderedPitch,
                fov: m.camera.fov,
                zoom: m.camera.zoom,
              },
              ...(naturalY !== y ? { naturalY } : {}),
              layers: window.physical ? 'landscape' : 'reader',
              dpr: m.renderer.getPixelRatio(),
              view: m.mode,
              open: m.openCenter,
              panel: m.activePanel?.id,
              ms: performance.now() - start,
              calls: info.render.calls,
              triangles: info.render.triangles,
              ...info.memory,
              heap: performance.memory?.usedJSHeapSize,
            };
          }, targetY);
          assert.deepEqual(errors, []);
          if (stage === 'close') assert(data.open, world + ' expected unmarked land, got ' + data.panel);
          if (stage === 'search') assert.equal(data.panel, 'kirtan');
          await page.screenshot({ path: dir + '/' + name + '.png' });
          frames.push({ name, world, stage, place, width, height, ...data });
          writeFileSync(dir + '/frames.json', JSON.stringify(frames, null, 2));
        }
        if (!study) await snap('reader', 350);
        const styles = await page.addStyleTag({
          content: '#atlas > :not(#map),#map > :not(canvas){visibility:hidden!important}',
        });
        await page.evaluate(() => {
          window.physical = true;
        });
        if (study) {
          for (const [site, east, south] of contrasts[world]) {
            await page.evaluate(
              ([x, z]) => {
                const m = window.readerMap;
                m.exploreGround(x, z);
                m.pose = { x, z, y: Math.max(0, m.height(x, z)), distance: 32, pitch: 0.71, yaw: -0.25 };
                m.queue();
              },
              [east, south],
            );
            await snap(site, 450);
            if (site === 'kirtan' || site === 'beors' || site === 'lake-azur' || site === 'winter') {
              await page.evaluate(() => {
                const m = window.readerMap;
                window.initialTone = m.renderer.toneMapping;
                m.renderer.toneMapping = 4; // THREE.ACESFilmicToneMapping
                m.renderer.toneMappingExposure = 0.84;
                m.queue();
              });
              await snap(site + '-aces', 250);
              await page.evaluate(() => {
                const m = window.readerMap;
                m.renderer.toneMapping = window.initialTone;
                m.renderer.toneMappingExposure = 1;
                document.documentElement.setAttribute('data-no-textures', '');
                m.queue();
              });
              await snap(site + '-paint', 230);
              await page.evaluate(() => document.documentElement.removeAttribute('data-no-textures'));
            }
            console.log(world, site);
          }
          await page.close();
          continue;
        }
        await snap('world');
        // Deterministic centring, then the same zoom handler as the reader buttons.
        await page.evaluate(
          ([x, z]) => {
            const m = window.readerMap;
            m.rememberWorld();
            m.pose = { ...m.pose, x, z };
            m.zoom(m.pose.distance / 205);
          },
          [x, z],
        );
        await snap('region');
        await page.evaluate(() => {
          const m = window.readerMap;
          m.zoom(m.pose.distance / 29);
        });
        await snap('close', 580);
        if (world === 'inheritance') {
          await styles.evaluate((el) => el.remove());
          await page.evaluate(() => {
            window.physical = false;
          });
          await page.click('#overview');
          for (let i = 0; i < 2; i++) {
            await page.fill('#search', place);
            await page.locator('#entries').getByText(place, { exact: true }).first().click({ timeout: 4000 });
            await page.waitForTimeout(170);
            if ((await page.getAttribute('#map', 'data-view')) === 'terrain') break;
          }
          await snap('search', 460);
        }
        console.log(world, width, frames.at(-1).name);
        await page.close();
      }
  } finally {
    await browser.close();
  }
}

function compare(before, after) {
  const read = (run) => JSON.parse(readFileSync(folder(run) + '/frames.json', 'utf8'));
  const pairs = matchFrames(read(before), read(after));
  const locked = pairs.filter(([, f]) => f.naturalY !== undefined).length;
  for (const pair of pairs)
    for (const [index, { name, width, height }] of pair.entries()) {
      assert(/^[a-z0-9-]+$/.test(name));
      const bytes = readFileSync(folder(index ? after : before) + '/' + name + '.png');
      assert.equal(bytes.readUInt32BE(16), width);
      assert.equal(bytes.readUInt32BE(20), height);
    }
  const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>Fiction Atlas · Landscape study</title><style>
body{margin:0 auto;max-width:1350px;background:#112329;color:#eedfbc;font:16px system-ui}header{padding:20px 14px}h1{font:32px Georgia;margin:0 0 18px}
select,button{font:inherit;background:#183238;color:inherit;padding:8px;border:1px solid #76918b;border-radius:4px}
input{display:block;margin:15px 0;width:100%;accent-color:#e3bb76}
figure{position:relative;margin:auto}img{display:block;width:100%}#left{position:absolute;inset:0;clip-path:inset(0 50% 0 0)}
i{position:absolute;top:0;bottom:0;left:50%;width:1px;background:white}footer{display:flex;justify-content:space-between}
</style><header><h1>Fiction Atlas · Landscape study</h1>
${locked ? '<p>' + locked + ' approaches use the earlier camera height because ground elevation changed. The reader openings use the default camera.</p>' : ''}
<button id="prev" aria-label="Previous">‹</button> <select aria-label="View">${pairs.map(([f]) => '<option value="' + f.name + '">' + f.name + '</option>').join('')}</select> <button id="next" aria-label="Next">›</button>
<input type="range" value="50" aria-label="Comparison split"><footer><span>${before}</span><span>${after}</span></footer></header>
<figure><img id="right" alt="Candidate"><img id="left" alt="Baseline"><i></i></figure>
<script>
const select=document.querySelector('select'),range=document.querySelector('input');
function show(){const file=select.value+'.png';document.querySelector('#left').src='../${before}/'+file;document.querySelector('#right').src=file;document.querySelector('figure').style.maxWidth=select.value.split('-').pop()+'px'}
select.onchange=show;
for(const [id,d] of [['prev',-1],['next',1]])document.getElementById(id).onclick=()=>{select.selectedIndex=(select.selectedIndex+d+select.length)%select.length;show()};
range.oninput=()=>{document.querySelector('#left').style.clipPath='inset(0 '+(100-range.value)+'% 0 0)';document.querySelector('i').style.left=range.value+'%'};
show();</script></html>`;
  writeFileSync(folder(after) + '/index.html', html);
  console.log(pairs.length, 'matched frames', folder(after));
}

if (fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const [action, a, b, reference] = process.argv.slice(2);
  if (action === 'capture' || action === 'contrasts') await capture(a, b, action === 'contrasts', reference);
  else if (action === 'compare') compare(a, b);
  else throw Error('Use capture or contrasts <run> <port> or compare <before> <after>');
}

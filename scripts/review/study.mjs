// Capture the reader's actual models in a fresh private directory.
// node scripts/review/study.mjs p3-start 4263 pilots [world ...]
import assert from 'node:assert/strict';
import { wallViews } from './presets.mjs';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const pilots = [
  ['inheritance', 'ellesmera', 'eldest', 'chapter-27', 'loft'],
  ['malazan', 'darujhistan', 'gardens-of-the-moon', 'chapter-5', 'city'],
  ['middle-earth', 'minas-tirith', 'return-of-the-king', 'book-5-chapter-1', 'white'],
  ['asoiaf', 'winterfell', 'a-game-of-thrones', 'chapter-24', 'winter'],
  ['inheritance', 'ellesmera', 'eldest', 'chapter-26', 'glade'],
  ['inheritance', 'ellesmera', 'eragon', 'start', 'wood'],
  ['malazan', 'darujhistan', 'gardens-of-the-moon', 'start', 'harbour'],
  ['middle-earth', 'minas-tirith', 'fellowship', 'start', 'hill'],
  ['asoiaf', 'winterfell', 'a-game-of-thrones', 'chapter-8', 'walls'],
  ['asoiaf', 'winterfell', 'a-game-of-thrones', 'start', 'keep'],
];
// Include both standing geographical markers and the first released
// landmark plans. The last four rows are actual observations in the reader.
export const cities = [
  ...pilots.slice(0, 4),
  ...[
    'highgarden',
    'storms-end',
    'casterly-rock',
    'dragonstone',
    'sunspear',
    'kings-landing',
    'lannisport',
  ].map((id) => ['asoiaf', id, 'a-game-of-thrones', 'start', id]),
  ['asoiaf', 'the-eyrie', 'a-game-of-thrones', 'chapter-34', 'eyrie'],
  ['asoiaf', 'the-twins', 'a-game-of-thrones', 'chapter-59', 'twins'],
  ['asoiaf', 'riverrun', 'a-game-of-thrones', 'chapter-71', 'riverrun'],
  ['asoiaf', 'pyke', 'a-clash-of-kings', 'chapter-11', 'pyke'],
  ['asoiaf', 'castle-black', 'a-game-of-thrones', 'chapter-19', 'castle-black'],
  ['asoiaf', 'braavos', 'a-feast-for-crows', 'chapter-6', 'braavos'],
  ['middle-earth', 'rivendell', 'fellowship', 'book-2-chapter-1', 'rivendell'],
  ['middle-earth', 'edoras', 'two-towers', 'book-3-chapter-6', 'edoras'],
  ['middle-earth', 'bree', 'fellowship', 'book-1-chapter-9', 'bree'],
  ['inheritance', 'carvahall', 'eragon', 'palancar-valley', 'carvahall'],
  ['inheritance', 'ceris', 'eldest', 'chapter-20', 'ceris'],
  ['inheritance', 'teirm', 'eragon', 'chapter-24', 'teirm'],
  ['inheritance', 'uru-baen', 'inheritance', 'chapter-58', 'uru-baen'],
  ['malazan', 'letheras', 'gardens-of-the-moon', 'start', 'letheras'],
  ['malazan', 'malaz-city', 'gardens-of-the-moon', 'start', 'malaz-city'],
  ['malazan', 'pale', 'gardens-of-the-moon', 'chapter-2', 'moon-pale'],
  ['malazan', 'darujhistan', 'gardens-of-the-moon', 'chapter-23', 'moon-east'],
  ['malazan', 'darujhistan', 'gardens-of-the-moon', 'chapter-24', 'moon-west'],
  ['malazan', 'coral', 'memories-of-ice', 'chapter-25', 'moon-coral'],
];
export function compareFrames(a, b) {
  assert.ok(a.length);
  assert.equal(a.length, b.length);
  const lookup = new Map(a.map((x) => [x.name, x]));
  for (const x of b) {
    const y = lookup.get(x.name);
    assert.ok(y, x.name);
    // Early galleries recorded just the requested place, before activePanel was captured.
    assert.equal(x.activePanel, y.activePanel, x.name + ' active panel');
    for (const k of [
      'place',
      'world',
      'book',
      'section',
      'pose',
      'width',
      'height',
      'scale',
      'layer',
      'angle',
      'mode',
      'form',
      'dpr',
    ]) {
      assert.notEqual(x[k], undefined, k);
      assert.deepEqual(x[k], y[k], x.name + ' ' + k);
    }
    lookup.delete(x.name);
  }
  assert.equal(lookup.size, 0);
}

export function selectStudies(scope, selected) {
  const expanded = ['cities', 'draft'].includes(scope);
  assert(expanded || ['wall', 'pilots', 'quick', 'releases'].includes(scope), 'Unknown capture scope');
  if (scope === 'wall') {
    for (const key of selected) assert(Object.hasOwn(wallViews, key), 'Unknown Wall view ' + key);
    return cities.filter((row) => row[4] === 'castle-black');
  }
  const choices = expanded ? cities : pilots.slice(0, scope === 'releases' ? pilots.length : 4);
  const rows = choices.filter(
    ([world, , , , id]) => !selected.length || selected.includes(world) || selected.includes(id),
  );
  for (const key of selected)
    assert(
      rows.some((row) => row[0] === key || row[4] === key),
      'Unknown study ' + key,
    );
  return rows;
}

export async function capture(run, port, scope, ...selected) {
  const { chromium } = await import('playwright');
  assert(/^[a-z0-9-]+$/.test(run) && /^\d+$/.test(port));
  const expanded = ['cities', 'draft'].includes(scope);
  const rows = selectStudies(scope, selected);
  const dir = '.review/' + run;
  mkdirSync('.review', { recursive: true });
  mkdirSync(dir); // Reject partial runs as well as completed galleries.
  const frames = [];
  const browser = await chromium.launch({
    channel: process.env.FICTION_ATLAS_BROWSER_CHANNEL ?? 'chrome',
    args: ['--enable-precise-memory-info'],
  });
  writeFileSync(
    dir + '/environment.json',
    JSON.stringify(
      {
        browser: browser.version(),
        channel: process.env.FICTION_ATLAS_BROWSER_CHANNEL ?? 'chrome',
        platform: process.platform,
        architecture: process.arch,
        node: process.version,
        reducedMotion: true,
      },
      null,
      2,
    ),
    { flag: 'wx' },
  );
  async function inspect([world, place, book, section, id]) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 1000));
    });
    await page.routeWebSocket(/.*/, () => {});
    await page.addInitScript(() => {
      window.pending = 0;
      const decode = window.createImageBitmap;
      window.createImageBitmap = function (...a) {
        window.pending++;
        return decode.apply(window, a).finally(() => window.pending--);
      };
    });
    await page.route('**/engine/renderer/world-map.ts*', async (route) => {
      const response = await route.fetch();
      await route.fulfill({
        response,
        body:
          (await response.text()) +
          `
        const draw=WorldMap.prototype.draw;
        WorldMap.prototype.draw=function(t){window.study=this;return draw.call(this,t)};
      `,
      });
    });
    await page.goto('http://127.0.0.1:' + port + '/?world=' + world);
    const ready = () =>
      page
        .locator('#search:enabled')
        .waitFor({ timeout: 35000 })
        .catch(async (e) => {
          console.error(id, errors, (await page.locator('body').innerText()).slice(0, 400));
          throw e;
        });
    await ready();
    await page.evaluate(() => document.fonts.ready);
    const select = async (key, value) => {
      if ((await page.inputValue(key)) !== value) {
        await page.selectOption(key, value);
        await ready();
      }
    };
    await select('#volume', book);
    await select('#checkpoint', section);
    const css = await page.addStyleTag({
      content: '#atlas > :not(#map),#map > :not(canvas){visibility:hidden!important}',
    });

    async function saveFrame(angle, layer, width, height, mode) {
      const name = [id, width, layer, angle].join('-');
      const path = dir + '/' + name + '.png';
      assert(!existsSync(path), path);
      if (layer === 'lit') {
        await page.waitForTimeout(100);
        await page.waitForLoadState('networkidle');
        await page.waitForFunction(() => window.pending === 0);
      }
      const state = await page.evaluate(async () => {
        const m = window.study;
        m.queue();
        for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
        const { render, memory } = m.renderer.info;
        return {
          activePanel: m.activePanel?.id ?? null,
          book: document.querySelector('#volume').value,
          section: document.querySelector('#checkpoint').value,
          form: m.activePanel?.approach?.form ?? 'base',
          mode: m.mode,
          scale: m.sceneScale,
          pose: { ...m.pose, pitch: m.renderedPitch, fov: m.camera.fov },
          dpr: m.renderer.getPixelRatio(),
          calls: render.calls,
          triangles: render.triangles,
          ...memory,
        };
      });
      assert.deepEqual([state.book, state.section], [book, section]);
      if (mode === 'site') assert.equal(state.activePanel, place);
      else assert.equal(state.mode, mode === 'chart' ? 'world' : 'terrain');
      assert.deepEqual(errors, []);
      await page.screenshot({ path });
      frames.push({ world, place, name, layer, angle, width, height, ...state });
      writeFileSync(dir + '/frames.json', JSON.stringify(frames, null, 2));
    }
    if (scope === 'wall') {
      for (const [angle, view] of Object.entries(wallViews)) {
        if (selected.length && !selected.includes(angle)) continue;
        const { width, height, mode } = view;
        await page.setViewportSize({ width, height });
        await page.evaluate(
          ({ mode, pose, place }) => {
            const m = window.study;
            m.overview();
            if (mode === 'site') {
              m.focusPanel(place);
              m.focusPanel(place);
            }
            if (mode === 'ground') m.exploreGround(pose.x, pose.z);
            Object.assign(m.pose, pose);
            m.queue();
          },
          { ...view, place },
        );
        await page.evaluate(() => new Promise(requestAnimationFrame));
        await saveFrame(angle, 'lit', width, height, mode);
      }
      await page.close();
      return;
    }
    const moon = id.startsWith('moon-');
    for (const width of scope === 'quick' || scope === 'draft' ? [1280] : [1280, 680]) {
      await page.setViewportSize({ width, height: 800 });
      await page.evaluate(() => {
        document.documentElement.setAttribute('data-no-textures', '');
        window.study.overview();
      });
      await page.waitForTimeout(90);
      const target = await page.evaluate((place) => {
        const m = window.study;
        m.focusPanel(place);
        m.focusPanel(place);
        return { ...m.pose, scale: m.sceneScale, mode: m.mode, place: m.activePanel?.id };
      }, place);
      assert.equal(target.place, place, id);
      assert.equal(target.mode, 'terrain', id);
      if (moon) {
        await page.waitForFunction(() => window.study.mobileLandmarks[0]?.landmark.object.visible);
        const mark = await page.evaluate(() => {
          const {
            at: [x, z],
            landmark,
          } = window.study.mobileLandmarks[0];
          return { x, z, y: landmark.object.getObjectByName('airborne fortress').position.y };
        });
        Object.assign(target, mark, { distance: width === 680 ? 9.3 : 7.9, pitch: 1.04, yaw: 0.06 });
      }
      const shots =
        scope === 'quick' ? ['approach', 'reverse', 'close'] : ['approach', 'quarter', 'reverse', 'close'];
      const layers =
        scope === 'quick'
          ? ['plain']
          : scope === 'draft'
            ? ['lit']
            : expanded && width === 680
              ? ['lit', 'reader']
              : ['plain', 'matte', 'lit', 'reader'];
      for (const layer of layers) {
        // Change only the diffuse term, after vertex colours, instances,
        // alpha cutouts, skinning and terrain morphs have been evaluated.
        await css.evaluate((el, layer) => {
          el.sheet.disabled = layer === 'reader';
        }, layer);
        await page.evaluate((layer) => {
          const m = window.study;
          document.documentElement.toggleAttribute(
            'data-no-textures',
            layer === 'matte' || layer === 'plain',
          );
          if (layer === 'matte') {
            window.restore = [];
            const seen = new Set();
            const visit = (o) => {
              if (!o.isMesh) return;
              for (const mat of [o.material].flat()) {
                if (!mat?.isMeshStandardMaterial || seen.has(mat)) continue;
                seen.add(mat);
                const compile = mat.onBeforeCompile,
                  key = mat.customProgramCacheKey,
                  base = mat.customProgramCacheKey();
                mat.customProgramCacheKey = () => base + '-clay';
                mat.onBeforeCompile = function (s, r) {
                  compile.call(this, s, r);
                  if (s.uniforms.canopyWeight)
                    s.fragmentShader = s.fragmentShader.replace(
                      'vGladePoint,vGladeView),canopyWeight);',
                      'vGladePoint,vGladeView),0.);',
                    );
                  s.fragmentShader = s.fragmentShader.replace(
                    '#include <alphatest_fragment>',
                    '#include <alphatest_fragment>\n diffuseColor.rgb=vec3(.53);',
                  );
                };
                mat.needsUpdate = true;
                window.restore.push(() => {
                  mat.onBeforeCompile = compile;
                  mat.customProgramCacheKey = key;
                  mat.needsUpdate = true;
                });
              }
            };
            m.stage.traverse(visit);
            m.mobileLayer.traverse(visit);
          } else if (window.restore) {
            window.restore.forEach((f) => f());
            delete window.restore;
          }
          m.queue();
        }, layer);
        for (const angle of layer === 'reader' || (expanded && width === 680)
          ? ['approach']
          : expanded && layer === 'matte'
            ? ['approach', 'reverse']
            : shots) {
          await page.evaluate(
            ({ angle, target, moon }) => {
              const { scale, mode, place: unused, ...p } = target;
              if (angle === 'quarter')
                Object.assign(p, { yaw: 0.84, pitch: 0.84, distance: p.distance * 0.86 });
              if (angle === 'reverse') Object.assign(p, { yaw: 3.59, pitch: 0.81 });
              if (angle === 'close')
                Object.assign(p, {
                  yaw: 0.42,
                  pitch: moon ? 1.13 : 0.89,
                  distance: moon ? 4.85 : Math.max(31 * scale, p.distance * 0.49),
                });
              const m = window.study;
              m.pose = p;
              m.queue();
            },
            { target, angle, moon },
          );
          await saveFrame(angle, layer, width, 800, 'site');
        }
        console.log(id, width, layer, target.distance / target.scale);
      }
    }
    await page.close();
  }
  try {
    for (let i = 0; i < rows.length; i += 2) await Promise.all(rows.slice(i, i + 2).map(inspect));
  } finally {
    await browser.close();
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [command, ...args] = process.argv.slice(2);
  if (command === 'compare') {
    assert(args.length === 2 && args.every((run) => /^[a-z0-9-]+$/.test(run)));
    compareFrames(...args.map((run) => JSON.parse(readFileSync('.review/' + run + '/frames.json'))));
  } else await capture(command, ...args);
}

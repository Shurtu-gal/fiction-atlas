// Run against local Vite with node scripts/base-map-motion.mjs motion-final 4263 [world ...]
// Set ATLAS_MOTION_MODE=measure for an unrecorded cold trip and two warm repeats.
import { reviewFolder } from './base-map-frames.mjs';
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';

const [folder = 'motion-final', port = '4263', ...requested] = process.argv.slice(2);
const worlds = {
  malazan: ['Malazan', 'Darujhistan', 'darujhistan'],
  inheritance: ['Inheritance', 'Carvahall', 'carvahall'],
  'middle-earth': ['Middle-earth', 'Rivendell', 'rivendell'],
  asoiaf: ['Ice & Fire', 'Winterfell', 'winterfell'],
};
assert(/^[a-z0-9-]+$/.test(folder) && /^\d+$/.test(port) && requested.every((w) => Object.hasOwn(worlds, w)));
const reviewRound = process.env.ATLAS_REVIEW_ROUND ?? '3';
assert(reviewRound.startsWith('3'));
const root = reviewFolder(reviewRound),
  dir = resolve(root, folder);
const mode = process.env.ATLAS_MOTION_MODE ?? 'record';
assert(['record', 'measure'].includes(mode), 'ATLAS_MOTION_MODE must be record or measure');
const tripCount = mode === 'record' ? 1 : Number(process.env.ATLAS_MOTION_TRIPS ?? 3);
assert(
  mode === 'record' || (Number.isSafeInteger(tripCount) && tripCount >= 2),
  'Measurements require a cold trip and at least one warm repeat',
);
mkdirSync(root, { recursive: true });
mkdirSync(dir); // Keep existing evidence intact.
const viewport = { width: 1280, height: 800 },
  fps = 30;
const browser = await chromium.launch({
  channel: process.env.FICTION_ATLAS_BROWSER_CHANNEL || 'chrome',
  headless: true,
  args: ['--enable-precise-memory-info'],
});
const summary = [];
const round = (n) => Number(n.toFixed(2));
function timings(intervals) {
  const sorted = intervals.toSorted((a, b) => a - b);
  if (!sorted.length) return { intervals: 0 };
  const total = intervals.reduce((a, b) => a + b, 0);
  const percentile = (p) => round(sorted[Math.ceil(p * sorted.length) - 1]);
  return {
    intervals: sorted.length,
    meanFps: round((1000 * intervals.length) / total),
    p50Ms: percentile(0.5),
    p95Ms: percentile(0.95),
    worstMs: percentile(1),
  };
}
async function record(page) {
  const session = await page.context().newCDPSession(page),
    frames = [];
  session.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
    void session.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
    frames.push({ t: metadata.timestamp, bytes: Buffer.from(data, 'base64') });
  });
  await session.send('Page.startScreencast', {
    format: 'jpeg',
    quality: 89,
    maxWidth: viewport.width,
    maxHeight: viewport.height,
    everyNthFrame: 1,
  });
  return async (path) => {
    await session.send('Page.stopScreencast');
    await session.detach();
    assert(frames.length > 10, 'Screencast too short');
    // Preserve measured CDP presentation timestamps, including slow frames.
    const job = spawn(
      'ffmpeg',
      [
        '-loglevel',
        'error',
        '-n',
        '-f',
        'image2pipe',
        '-framerate',
        String(fps),
        '-vcodec',
        'mjpeg',
        '-i',
        '-',
        '-an',
        '-c:v',
        'libx264',
        '-preset',
        'veryfast',
        '-crf',
        '18',
        '-pix_fmt',
        'yuv420p',
        '-movflags',
        '+faststart',
        path,
      ],
      { stdio: ['pipe', 'ignore', 'inherit'] },
    );
    const done = once(job, 'close');
    let n = 0;
    for (const [i, f] of frames.entries()) {
      const end = Math.round(((frames[i + 1]?.t ?? f.t + 0.55) - frames[0].t) * fps);
      while (n < end) {
        if (!job.stdin.write(f.bytes)) await once(job.stdin, 'drain');
        n++;
      }
    }
    job.stdin.end();
    assert.equal((await done)[0], 0, 'ffmpeg failed');
    return { frames: frames.length, seconds: round(n / fps), encodedFps: fps };
  };
}

// Observe allocations, including render targets and textures loaded before the draw hook.
function observeTextures() {
  const textures = new WeakMap(),
    ids = new WeakMap();
  let nextId = 0;
  const prototype = WebGL2RenderingContext.prototype;
  function track(name, observe) {
    const call = prototype[name];
    prototype[name] = function (...args) {
      const result = call.apply(this, args);
      observe(this, args);
      return result;
    };
  }
  track('deleteTexture', (gl, [texture]) => textures.get(gl)?.delete(ids.get(texture)));
  function allocated(gl, target, internalFormat, width, height, depth, levels) {
    if (!width || !height) return;
    const cubeFace = target >= gl.TEXTURE_CUBE_MAP_POSITIVE_X && target <= gl.TEXTURE_CUBE_MAP_NEGATIVE_Z;
    const [binding, kind] =
      {
        [gl.TEXTURE_2D]: [gl.TEXTURE_BINDING_2D, '2d'],
        [gl.TEXTURE_CUBE_MAP]: [gl.TEXTURE_BINDING_CUBE_MAP, 'cube'],
        [gl.TEXTURE_3D]: [gl.TEXTURE_BINDING_3D, '3d'],
        [gl.TEXTURE_2D_ARRAY]: [gl.TEXTURE_BINDING_2D_ARRAY, 'array'],
      }[cubeFace ? gl.TEXTURE_CUBE_MAP : target] ?? [];
    if (!binding) return;
    const texture = gl.getParameter(binding);
    if (!texture) return;
    // Only retain dimensions and an ID so the observer cannot keep textures alive.
    if (!ids.has(texture)) ids.set(texture, ++nextId);
    if (!textures.has(gl)) textures.set(gl, new Map());
    textures
      .get(gl)
      .set(ids.get(texture), {
        target: kind,
        internalFormat,
        width,
        height,
        depth,
        levels: levels === null ? null : Math.trunc(levels),
      });
  }
  track('texStorage2D', (gl, [target, levels, format, width, height]) =>
    allocated(gl, target, format, width, height, 1, levels),
  );
  track('texStorage3D', (gl, [target, levels, format, width, height, depth]) =>
    allocated(gl, target, format, width, height, depth, levels),
  );
  track('texImage2D', (gl, [target, level, format, width, height, source, ...rest]) => {
    if (level !== 0) return;
    if (rest.length) allocated(gl, target, format, width, height, 1, null);
    else
      allocated(
        gl,
        target,
        format,
        source?.videoWidth || source?.width,
        source?.videoHeight || source?.height,
        1,
        null,
      );
  });
  track('texImage3D', (gl, [target, level, format, width, height, depth]) => {
    if (level === 0) allocated(gl, target, format, width, height, depth, null);
  });
  window.atlasTextureInventory = (gl) => {
    const groups = new Map();
    const live = textures.get(gl);
    for (const dimensions of live?.values() ?? []) {
      const key = JSON.stringify(dimensions);
      if (!groups.has(key)) groups.set(key, { ...dimensions, count: 0 });
      groups.get(key).count++;
    }
    return { count: live?.size ?? 0, dimensions: [...groups.values()] };
  };
}

async function traceDraws() {
  const url = performance
    .getEntriesByType('resource')
    .find((e) => e.name.includes('/engine/renderer/world-map.ts')).name;
  const { WorldMap } = await import(url),
    draw = WorldMap.prototype.draw;
  function counters(renderer) {
    const { memory, programs, render } = renderer.info;
    return {
      heap: performance.memory?.usedJSHeapSize ?? null,
      ...memory,
      triangles: render.triangles,
      drawCalls: render.calls,
      programs: programs?.length ?? null,
    };
  }
  const p = (window.capture = { frames: [], phase: 'idle' });
  p.resources = () => {
    if (!p.renderer) return null;
    return {
      ...counters(p.renderer),
      textureAllocations: window.atlasTextureInventory(p.renderer.getContext()),
    };
  };
  WorldMap.prototype.draw = function (t) {
    const renderer = this.renderer;
    if (!renderer) throw Error('Motion review requires the WebGL renderer');
    if (!p.renderer) {
      p.renderer = renderer;
      p.beforeFirstDraw = p.resources();
      const gl = renderer.getContext();
      const debug = gl.getExtension('WEBGL_debug_renderer_info');
      p.device = {
        unmasked: !!debug,
        vendor: gl.getParameter(debug?.UNMASKED_VENDOR_WEBGL ?? gl.VENDOR),
        renderer: gl.getParameter(debug?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER),
        devicePixelRatio: window.devicePixelRatio,
        drawingBuffer: [gl.drawingBufferWidth, gl.drawingBufferHeight],
      };
    }
    p.initial ??= { ...this.pose };
    const start = performance.now();
    const result = draw.call(this, t);
    const submitMs = performance.now() - start;
    p.pose = { ...this.pose };
    p.flying = !!this.flight;
    p.frames.push({
      phase: p.phase,
      at: t,
      submitMs,
      ...counters(renderer),
      ...this.pose,
      tilt: this.renderedPitch,
      view: this.mode,
    });
    return result;
  };
}

async function run(world) {
  const [expected, place, id] = worlds[world],
    base = dir + '/' + world;
  const page = await browser.newPage({ viewport, reducedMotion: 'no-preference' });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 250));
  });
  await page.routeWebSocket(/.*/, () => {});
  await page.addInitScript(observeTextures);
  await page.goto('http://127.0.0.1:' + port + '/?world=' + world);
  await page.locator('#search:enabled').waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(330);
  // Observe the renderer and drive navigation only through the reader's controls.
  await page.evaluate(traceDraws);
  const snapshot = () =>
    page.evaluate(() => {
      const { view, panel, distance, pitch, yaw } = document.querySelector('#map').dataset;
      return {
        library: document.querySelector('#library').value,
        title: document.querySelector('#title').textContent,
        documentTitle: document.title,
        checkpoint: document.querySelector('#checkpoint').value,
        view,
        panel,
        distance: +distance,
        pitch: +pitch,
        yaw: +yaw,
        pose: window.capture.pose,
        autoTilt: document.querySelector('#auto-tilt').getAttribute('aria-pressed') === 'true',
      };
    });
  const resources = () => page.evaluate(() => window.capture.resources());
  const phase = (name) =>
    page.evaluate((s) => {
      window.capture.phase = s;
    }, name);
  const settle = async () => {
    await page.waitForFunction(
      () => window.capture.frames.at(-1)?.phase === window.capture.phase && !window.capture.flying,
      null,
      { timeout: 8000 },
    );
    await phase('idle');
    await page.waitForTimeout(185);
    return snapshot();
  };
  async function approach(name) {
    const pin = page.locator('#map [data-map-panel="' + id + '"]');
    let target = pin;
    if (!(await pin.isVisible())) {
      await page.fill('#search', place);
      target = page.locator('#entries').getByText(place, { exact: true }).first();
    }
    await phase(name);
    await target.click({ timeout: 4500 });
    return settle();
  }
  async function trip() {
    const start = await snapshot();
    const startResources = await resources();
    assert.equal(start.library, world);
    assert.equal(start.title, expected);
    assert(start.documentTitle.endsWith(expected + ' Atlas'));
    assert.equal(start.view, 'world');
    await page.waitForTimeout(480);
    const region = await approach('region');
    const regionResources = await resources();
    assert.equal(region.panel, id);
    await page.waitForTimeout(280);
    const local = await approach('landmark');
    const localResources = await resources();
    assert.equal(local.panel, id);
    await page.mouse.move(640, 400);
    await phase('wheel');
    for (let i = 0; i < 14; i++) await page.mouse.wheel(0, -13);
    await page.waitForTimeout(120);
    await phase('idle');
    const close = await snapshot();
    const closeResources = await resources();
    const [x, y] = await page.evaluate(() => {
      for (const x of [590, 710, 510, 770])
        for (const y of [453, 355, 518]) {
          if (document.elementFromPoint(x, y)?.tagName === 'CANVAS') return [x, y];
        }
      throw Error('No clear map area for drag');
    });
    async function drag(name, button, dx, dy, steps) {
      await page.mouse.move(x, y);
      await page.mouse.down({ button });
      await phase(name);
      await page.mouse.move(x + dx, y + dy, { steps });
      await page.mouse.up({ button });
      return settle();
    }
    const pan = await drag('pan', 'left', 74, -24, 20);
    const orbit = await drag('orbit', 'right', 145, pan.pitch > 25 ? 49 : -57, 34);
    const orbitResources = await resources();
    await page.waitForTimeout(460);
    await phase('overview');
    await page.locator('#overview').click();
    const back = await settle();
    const retained = await resources();
    const { initial, beforeFirstDraw, frames } = await page.evaluate(() => {
      const { initial, beforeFirstDraw, frames } = window.capture;
      window.capture.frames = [];
      return { initial, beforeFirstDraw, frames };
    });
    start.pose ??= initial;
    const matches =
      Object.keys(start)
        .filter((k) => k !== 'pose')
        .every((k) => start[k] === back[k]) &&
      ['x', 'y', 'z', 'yaw', 'distance'].every((k) => Math.abs(start.pose[k] - back.pose[k]) < 0.00001);
    const motion = frames.filter((f) => f.phase !== 'idle');
    const intervals = frames.flatMap((f, i) =>
      i && f.phase !== 'idle' && f.phase === frames[i - 1].phase && f.at > frames[i - 1].at
        ? [{ phase: f.phase, ms: f.at - frames[i - 1].at }]
        : [],
    );
    const peak = (k) => motion.reduce((best, f) => (f[k] == null ? best : Math.max(best ?? 0, f[k])), null);
    const heap = peak('heap');
    const stages = { start, region, local, close, pan, orbit, back };
    return {
      returned: matches,
      stages,
      frames,
      performance: timings(intervals.map((i) => i.ms)),
      phases: Object.fromEntries(
        [...new Set(motion.map((f) => f.phase))].map((p) => [
          p,
          timings(intervals.filter((i) => i.phase === p).map((i) => i.ms)),
        ]),
      ),
      peak: {
        jsHeapMiB: heap === null ? null : round(heap / 1048576),
        geometries: peak('geometries'),
        textures: peak('textures'),
        programs: peak('programs'),
        triangles: peak('triangles'),
        drawCalls: peak('drawCalls'),
        submitMs: peak('submitMs'),
      },
      resources: {
        start: startResources ?? beforeFirstDraw,
        region: regionResources,
        local: localResources,
        close: closeResources,
        orbit: orbitResources,
        retained,
      },
    };
  }
  const finish = mode === 'record' ? await record(page) : null;
  const trips = [];
  for (let i = 0; i < tripCount; i++)
    trips.push({ run: i + 1, temperature: i === 0 ? 'cold' : 'warm', ...(await trip()) });
  const video = finish ? await finish(base + '.mp4') : null;
  const device = await page.evaluate(() => window.capture.device);
  await page.close();
  const tripSummaries = trips.map(({ frames, ...trip }) => trip);
  const [{ run, temperature, ...cold }] = tripSummaries;
  const result = {
    world,
    place,
    video,
    device,
    ...cold,
    errors,
    trips: tripSummaries,
    note: 'Draw intervals are successive map draw timestamps within each active input or flight. Heap is page performance.memory without forced GC. Three.js draw calls and triangles cover the main render pass. Texture dimensions track WebGL base allocations through explicit deletion. Counts do not measure GPU bytes. Warm trips reuse the page and return to overview between visits.',
  };
  writeFileSync(
    base + '.json',
    JSON.stringify(
      { ...result, frames: trips[0].frames, warmFrames: trips.slice(1).map((trip) => trip.frames) },
      null,
      2,
    ),
  );
  console.log(
    world,
    JSON.stringify({
      video,
      device,
      trips: result.trips.map(({ temperature, returned, performance, peak, resources }) => ({
        temperature,
        returned,
        performance,
        peak,
        retained: {
          geometries: resources.retained.geometries,
          textures: resources.retained.textures,
          programs: resources.retained.programs,
        },
      })),
      errors,
    }),
  );
  summary.push(result);
  writeFileSync(
    dir + '/summary.json',
    JSON.stringify({ mode, viewport, chrome: browser.version(), worlds: summary }, null, 2),
  );
  for (const {
    returned,
    stages: { start, region, local, close, pan, orbit, back },
  } of trips) {
    assert.equal(returned, true, world + ' return frame');
    assert.equal(region.view, 'region');
    assert.equal(local.view, 'terrain');
    assert(
      region.distance < start.distance &&
        local.distance < region.distance &&
        close.distance <= local.distance,
    );
    assert(local.autoTilt && local.pitch > start.pitch, 'Automatic tilt during descent');
    assert(Math.hypot(pan.pose.x - close.pose.x, pan.pose.z - close.pose.z) > 0.0001, 'Pan');
    assert(
      !orbit.autoTilt && Math.abs(orbit.yaw) > 10 && Math.abs(orbit.pitch - pan.pitch) > 5,
      'Manual tilt and orbit',
    );
    assert(back.autoTilt, 'Automatic tilt restored on return');
  }
  assert.deepEqual(errors, []);
}
try {
  for (const world of requested.length ? new Set(requested) : Object.keys(worlds)) await run(world);
} finally {
  await browser.close();
}

import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { mkdir, mkdtemp, readFile, realpath, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir, arch, release } from 'node:os';
import { extname, join, resolve, sep } from 'node:path';
import { execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { parseArgs } from 'node:util';
import { pathToFileURL } from 'node:url';

const mime = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.ktx2': 'image/ktx2',
  '.glb': 'model/gltf-binary',
};

async function serveBuild(directory) {
  const root = await realpath(directory);
  const server = createServer(async (req, res) => {
    try {
      const path = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
      const file = await realpath(resolve(root, '.' + (path === '/' ? '/index.html' : path)));
      const info = await stat(file);
      const type = mime[extname(file)];
      if (!file.startsWith(root + sep) || !type || !info.isFile()) throw new Error('No asset');
      res.writeHead(200, { 'Content-Type': type, 'Content-Length': info.size, 'Cache-Control': 'no-store' });
      createReadStream(file)
        .on('error', () => res.destroy())
        .pipe(res);
    } catch {
      res.writeHead(404).end();
    }
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  return { url: 'http://127.0.0.1:' + server.address().port + '/', close: () => server.close() };
}

// Installed before app code. Count submitted GL draws (including shadow passes)
// and allocated GL textures. rAF deltas are main-thread cadence, not GPU timings.
function installProbe() {
  const textures = new WeakMap();
  const viewLocations = new WeakSet();
  const requestFrame = window.requestAnimationFrame;
  let draws = 0,
    triangles = 0,
    frames = 0,
    view,
    renderer,
    lastTime,
    lastFrame;
  let firstFrame;
  const segments = [];
  let deltas = [];
  let active = false;
  const proto = WebGL2RenderingContext.prototype;
  const wrap = (method, after) => {
    const original = proto[method];
    proto[method] = function (...args) {
      const result = original.apply(this, args);
      after(this, args, result);
      return result;
    };
  };
  function count(gl, mode, count, instances = 1) {
    if (!gl.canvas.classList?.contains('map-canvas')) return;
    draws++;
    if (mode === gl.TRIANGLES) triangles += Math.floor(count / 3) * instances;
    else if (mode === gl.TRIANGLE_STRIP || mode === gl.TRIANGLE_FAN)
      triangles += Math.max(0, count - 2) * instances;
  }
  wrap('drawArrays', (gl, [mode, , countVertices]) => count(gl, mode, countVertices));
  wrap('drawElements', (gl, [mode, countIndices]) => count(gl, mode, countIndices));
  wrap('drawArraysInstanced', (gl, [mode, , countVertices, instances]) =>
    count(gl, mode, countVertices, instances),
  );
  wrap('drawElementsInstanced', (gl, [mode, countIndices, , , instances]) =>
    count(gl, mode, countIndices, instances),
  );
  wrap('createTexture', (gl, args, texture) => {
    if (!texture) return;
    if (!textures.has(gl)) textures.set(gl, { count: 0, allocated: new WeakSet() });
    const state = textures.get(gl);
    state.allocated.add(texture);
    state.count++;
  });
  wrap('deleteTexture', (gl, [texture]) => {
    const state = textures.get(gl);
    if (state?.allocated.delete(texture)) state.count--;
  });
  wrap('getUniformLocation', (_, [, name], location) => {
    if (name === 'viewMatrix' && location) viewLocations.add(location);
  });
  wrap('uniformMatrix4fv', (_, [location, , data, offset = 0]) => {
    if (location && viewLocations.has(location)) view = Array.from(data.slice(offset, offset + 16));
  });
  window.requestAnimationFrame = (callback) =>
    requestFrame.call(window, (timestamp) => {
      const before = performance.now();
      draws = triangles = 0;
      callback(timestamp);
      if (!draws) return;
      if (firstFrame === undefined) {
        firstFrame = performance.now();
        const gl = document.querySelector('#map canvas').getContext('webgl2');
        const debug = gl.getExtension('WEBGL_debug_renderer_info');
        renderer = debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
      }
      if (active && lastTime !== undefined && timestamp > lastTime) deltas.push(timestamp - lastTime);
      lastTime = timestamp;
      lastFrame = { sequence: ++frames, draws, triangles, cpuMs: performance.now() - before };
    });
  window.goal2Probe = {
    start() {
      active = true;
      lastTime = undefined;
      deltas = [];
    },
    stop() {
      segments.push(deltas);
      active = false;
    },
    get() {
      const gl = document.querySelector('#map canvas.map-canvas')?.getContext('webgl2');
      return {
        frames,
        lastFrame,
        firstFrame,
        renderer,
        textures: textures.get(gl)?.count ?? 0,
        segments,
        view,
      };
    },
  };
}

const delay = (ms) => new Promise((done) => setTimeout(done, ms));
const readProbe = (page) => page.evaluate(() => window.goal2Probe.get());
const sizes = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'split', width: 680, height: 870 },
];

async function open(browser, url, size, pixelRatio, options = {}) {
  const viewport = { width: size.width, height: size.height };
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: pixelRatio,
    reducedMotion: options.reducedMotion ? 'reduce' : 'no-preference',
  });
  const substituted = [];
  const groundRequests = [];
  // An independent browser context starts each cold load with an empty HTTP cache.
  await context.route('**/*', (route) => {
    const asset = new URL(route.request().url());
    if (asset.origin !== new URL(url).origin) return route.abort();
    if (/aerial_grass_rock|forest_ground_04|rock_face_03/.test(asset.pathname))
      groundRequests.push(asset.pathname);
    const material =
      /(?:clay_roof_tiles_02|cobblestone_color|medieval_blocks_02|wood_planks_dirt|rough_plaster_broken)_(diff|nor_gl|arm)[^/]*\.(?:jpg|png|webp)$/.exec(
        asset.pathname,
      );
    if (!options.flatMaterials || !material) return route.continue();
    substituted.push(asset.pathname);
    const fill = material[1] === 'nor_gl' ? '#8080ff' : '#ffffff';
    return route.fulfill({
      contentType: 'image/svg+xml',
      body:
        '<svg xmlns="http://www.w3.org/2000/svg" width="4" height="4"><rect width="4" height="4" fill="' +
        fill +
        '"/></svg>',
    });
  });
  if (options.flatMaterials)
    await context.addInitScript(() => {
      document.addEventListener(
        'DOMContentLoaded',
        () => document.documentElement.setAttribute('data-no-textures', ''),
        { once: true },
      );
    });
  await context.addInitScript(installProbe);
  const page = await context.newPage();
  page.setDefaultTimeout(15_000);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error' && /THREE\.WebGL|shader error|WebGLProgram/i.test(message.text()))
      errors.push(message.text());
  });
  await page.goto(url, { waitUntil: 'load' });
  await page.locator('#search:enabled').waitFor();
  await page.waitForFunction(() => window.goal2Probe.get().frames > 0);
  const cold = await page.evaluate(() => {
    const navigation = performance.getEntriesByType('navigation')[0];
    const resources = performance.getEntriesByType('resource');
    return {
      firstDrawMs: window.goal2Probe.get().firstFrame,
      readerReadyMs: performance.now(),
      loadEventMs: navigation.loadEventEnd,
      transferredBytes: [navigation, ...resources].reduce((total, entry) => total + entry.transferSize, 0),
    };
  });
  await page.locator('#checkpoint').selectOption('chapter-5');
  await page.locator('#search:enabled').waitFor();
  await settle(page);
  return { page, context, cold, errors, substituted, groundRequests };
}

async function settle(page, quietMs = 125) {
  await page.evaluate(() => {
    window.goal2Still = undefined;
  });
  await page.waitForFunction(
    (quiet) => {
      const probe = window.goal2Probe.get();
      const now = performance.now();
      const previous = window.goal2Still;
      if (!previous || probe.frames !== previous.frames) {
        window.goal2Still = { frames: probe.frames, time: now };
        return false;
      }
      return now - previous.time >= quiet;
    },
    quietMs,
    { timeout: 12_000 },
  );
}

async function select(page, title, close = true) {
  await page.locator('#search').fill(title);
  await page.locator('#entries').getByText(title, { exact: true }).first().click();
  const card = page.getByRole('button', { name: 'Close source card' });
  if (close && (await card.isVisible())) await card.click();
  await settle(page);
}

async function overview(page) {
  await page.getByRole('button', { name: 'Return to overview' }).click();
  await page.waitForFunction(() => document.querySelector('#map').dataset.view === 'world');
  await settle(page);
}

async function pose(page, name) {
  return page.evaluate((name) => {
    const { dataset } = document.querySelector('#map');
    const { lastFrame, textures, view } = window.goal2Probe.get();
    const distance = Number(dataset.distance);
    // A view matrix is the inverse of a rigid camera transform. Its third row
    // points away from the view target. Recover the pose in atlas world units.
    const position = view
      ? [0, 1, 2].map(
          (index) =>
            -(view[4 * index] * view[12] + view[4 * index + 1] * view[13] + view[4 * index + 2] * view[14]),
        )
      : null;
    const target = position?.map((axis, index) => axis - view[4 * index + 2] * distance) ?? null;
    return {
      name,
      series: document.querySelector('#series')?.value || 'malazan',
      volume: document.querySelector('#volume').value,
      checkpoint: document.querySelector('#checkpoint').value,
      viewport: [innerWidth, innerHeight],
      pixelRatio: devicePixelRatio,
      pitch: Number(dataset.pitch),
      bearing: Number(dataset.yaw),
      distance,
      position,
      target,
      feature:
        dataset.feature ||
        document.querySelector('#map [data-map-marker][aria-pressed=true]')?.dataset.mapMarker ||
        null,
      tier: dataset.waterTier || dataset.detailTier || dataset.view,
      panel: dataset.panel || null,
      frame: lastFrame,
      textures,
    };
  }, name);
}

function summarize(samples) {
  const sorted = samples.toSorted((a, b) => a - b);
  const quantile = (p) => (sorted.length ? sorted[Math.ceil(sorted.length * p) - 1] : null);
  return { samples: samples.length, medianMs: quantile(0.5), p95Ms: quantile(0.95) };
}

async function journey(page, shot = async () => {}, measure = false) {
  const move = async (action) => {
    if (measure) await page.evaluate(() => window.goal2Probe.start());
    await action();
    if (measure) await page.evaluate(() => window.goal2Probe.stop());
  };
  await move(() => select(page, 'Lake Azur'));
  await shot('lake-azur');
  if (!measure) {
    await page.locator('#map [data-map-panel="darujhistan"]').click();
    await settle(page);
    await shot('darujhistan');
  }
  await move(() => select(page, 'Maiten River bridge'));
  await shot('maiten-crossing');
  if (!measure) {
    const map = page.locator('#map');
    await map.press('Shift+ArrowRight');
    const box = await map.boundingBox();
    await page.mouse.move(box.x + box.width * 0.58, box.y + box.height * 0.48);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.61, box.y + box.height * 0.5, { steps: 12 });
    await page.mouse.up();
    await settle(page);
    await shot('maiten-oblique');
    const marker = map.locator('[data-map-marker="maiten-bridge"]');
    if (await marker.isVisible()) {
      await marker.click();
      await settle(page);
      await shot('maiten-off-centre');
      const card = page.getByRole('button', { name: 'Close source card' });
      if (await card.isVisible()) await card.click();
    }
  }
  await move(() => overview(page));
}

async function record(page, viewport, destination) {
  const directory = await mkdtemp(join(tmpdir(), 'goal2-video-'));
  const cdp = await page.context().newCDPSession(page);
  const frames = [];
  cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
    void cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
    const file = 'frame-' + String(frames.length).padStart(5, '0') + '.jpg';
    frames.push({
      file,
      at: metadata.timestamp,
      saved: writeFile(join(directory, file), Buffer.from(data, 'base64')),
    });
  });
  await cdp.send('Page.startScreencast', {
    format: 'jpeg',
    quality: 86,
    everyNthFrame: 1,
    maxWidth: viewport.width,
    maxHeight: viewport.height,
  });
  return async () => {
    try {
      await cdp.send('Page.stopScreencast');
      await Promise.all(frames.map((frame) => frame.saved));
      if (frames.length < 12) throw new Error('Only ' + frames.length + ' screencast frames');
      const manifest = frames
        .map(({ file, at }, index) => {
          const duration = Math.max(1 / 60, (frames[index + 1]?.at ?? at + 0.35) - at);
          return "file '" + file + "'\nduration " + duration.toFixed(4);
        })
        .concat("file '" + frames.at(-1).file + "'")
        .join('\n');
      await writeFile(join(directory, 'frames.txt'), manifest);
      execFileSync(
        'ffmpeg',
        [
          '-y',
          '-loglevel',
          'error',
          '-f',
          'concat',
          '-safe',
          '1',
          '-i',
          'frames.txt',
          '-vf',
          'fps=30,scale=trunc(iw/2)*2:trunc(ih/2)*2',
          '-c:v',
          'libx264',
          '-crf',
          '18',
          '-pix_fmt',
          'yuv420p',
          '-movflags',
          '+faststart',
          destination,
        ],
        { cwd: directory },
      );
      return frames.length;
    } finally {
      await cdp.detach().catch(() => {});
      await rm(directory, { recursive: true, force: true });
    }
  };
}

async function captureReversal(page) {
  const wheel = [];
  const map = page.locator('#map');
  for (const movement of [160, 160, 160, 160, 32, 32, 32, 32, -32, -32, -32, -32]) {
    // CDP's wheel input scales deltas at DPR 2. Dispatch a CSS-pixel delta
    // directly so the renderer receives the same input on both displays.
    await map.evaluate((element, deltaY) => {
      const box = element.getBoundingClientRect();
      element.dispatchEvent(
        new WheelEvent('wheel', {
          deltaY,
          deltaMode: WheelEvent.DOM_DELTA_PIXEL,
          bubbles: true,
          cancelable: true,
          clientX: box.x + box.width * 0.53,
          clientY: box.y + box.height * 0.46,
        }),
      );
    }, movement);
    await settle(page, 70);
    wheel.push({ wheelDelta: movement, ...(await pose(page, 'greenwater-reversal')) });
  }
  return wheel;
}

async function visual(browser, url, size, pixelRatio, output, video, art = false) {
  const { page, context, errors } = await open(browser, url, size, pixelRatio);
  const prefix = size.name + '-' + pixelRatio + 'x-';
  const poses = [];
  const shot = async (name) => {
    poses.push(await pose(page, name));
    await page.screenshot({ path: join(output, prefix + name + '.png') });
  };
  try {
    await shot('world');
    const finish = video ? await record(page, size, join(output, prefix + 'journey.mp4')) : null;
    let videoFrames;
    try {
      await journey(page, shot);
    } finally {
      if (finish) videoFrames = await finish();
    }
    await shot('world-return');
    await select(page, 'Greenwater Lake');
    await shot('greenwater-woodland');

    const wheel = await captureReversal(page);
    await shot('greenwater-reversal');
    if (art) {
      await overview(page);
      await select(page, 'Genabaris');
      await shot('genabaris-coast');
      if ((await page.locator('#map').getAttribute('data-view')) === 'region') {
        await page.locator('#map [data-map-panel="genabaris"]').click();
        await settle(page);
      }
      await shot('genabaris-harbour');
      await overview(page);
      await page.selectOption('#volume', 'memories-of-ice');
      await page.locator('#search:enabled').waitFor();
      await select(page, 'South Gate');
      await shot('capustan-gate');
      await select(page, 'Inner Square');
      await shot('capustan-centre');
    }
    if (errors.length) throw new Error(errors.join('\n'));
    return { poses, wheel, videoFrames };
  } finally {
    await context.close();
  }
}

async function refreshReversals(browser, url, report, output) {
  for (const size of sizes) {
    const captures = report.viewports[size.name]?.captures ?? {};
    for (const [dpr, capture] of Object.entries(captures)) {
      const { page, context, errors } = await open(browser, url, size, Number.parseInt(dpr, 10));
      try {
        await select(page, 'Greenwater Lake');
        capture.wheel = await captureReversal(page);
        const name = 'greenwater-reversal';
        const index = capture.poses.findIndex((row) => row.name === name);
        capture.poses[index] = await pose(page, name);
        await page.screenshot({ path: join(output, size.name + '-' + dpr + '-' + name + '.png') });
        if (errors.length) throw new Error(errors.join('\n'));
      } finally {
        await context.close();
      }
    }
  }
}

async function measure(browser, url, size) {
  const { page, context, cold, errors } = await open(browser, url, size, 1);
  try {
    const trips = [];
    for (let index = 0; index < 10; index++) {
      await journey(page, undefined, true);
      const { textures, lastFrame, segments } = await readProbe(page);
      const intervals = segments.slice(index * 3, index * 3 + 3).flat();
      trips.push({
        trip: index + 1,
        textures,
        callsAtOverview: lastFrame.draws,
        trianglesAtOverview: lastFrame.triangles,
        moving: summarize(intervals),
      });
      console.log(size.name + ' trip ' + (index + 1) + '/10');
    }
    const beforeIdle = await readProbe(page);
    await delay(1_100);
    const afterIdle = await readProbe(page);
    if (errors.length) throw new Error(errors.join('\n'));
    return {
      cold,
      gpu: afterIdle.renderer,
      trips,
      moving: summarize(afterIdle.segments.flat()),
      idleMs: 1_100,
      idleFrames: afterIdle.frames - beforeIdle.frames,
      idleTextureGrowth: afterIdle.textures - beforeIdle.textures,
    };
  } finally {
    await context.close();
  }
}

async function visualVariants(browser, url, size, output) {
  const variants = {};
  for (const option of ['reducedMotion', 'flatMaterials']) {
    const { page, context, errors, substituted, groundRequests } = await open(browser, url, size, 1, {
      [option]: true,
    });
    try {
      const poses = [];
      for (const [title, name] of [
        ['Lake Azur', 'lake-azur'],
        ['Maiten River bridge', 'maiten-crossing'],
        ['Greenwater Lake', 'greenwater-woodland'],
      ]) {
        await select(page, title);
        poses.push(await pose(page, name));
        await page.screenshot({ path: join(output, size.name + '-' + option + '-' + name + '.png') });
      }
      if (errors.length) throw new Error(errors.join('\n'));
      if (option === 'flatMaterials' && groundRequests.length)
        throw new Error('Unexpected scan in flat pass');
      variants[option] = { poses, substituted, groundRequests };
    } finally {
      await context.close();
    }
  }
  return variants;
}

export function inspectEvidence(report, baseline) {
  const faults = [];
  const cameraChanged = (old, current) =>
    ['position', 'target'].some(
      (key) =>
        old[key] && current[key] && Math.hypot(...old[key].map((value, i) => value - current[key][i])) > 0.1,
    );
  for (const [name, section] of Object.entries(report.viewports)) {
    const { performance, captures } = section;
    const warm = performance?.trips.slice(-5) ?? [];
    if (performance?.trips.length !== 10 || !performance?.moving.samples)
      faults.push(name + ': incomplete motion sample');
    if (warm.length && warm.at(-1).textures > warm[0].textures)
      faults.push(name + ': live textures grew over the final five trips');
    if (performance?.idleFrames || performance?.idleTextureGrowth)
      faults.push(name + ': rendering or texture allocation continued at idle');
    const before = baseline?.viewports[name]?.performance?.moving.p95Ms;
    const after = performance?.moving.p95Ms;
    if (before && after > before * 1.1)
      faults.push(name + ': moving p95 grew from ' + before + ' ms to ' + after + ' ms');
    for (const [dpr, capture] of Object.entries(captures)) {
      const previous = baseline?.viewports[name]?.captures[dpr];
      for (const current of capture.poses) {
        const label = name + '/' + dpr + '/' + current.name;
        if (current.frame?.draws <= 0 || !current.frame) faults.push(label + ': blank WebGL capture');
        const old = previous?.poses.find((entry) => entry.name === current.name);
        const onCitySheet = current.name.startsWith('capustan-');
        const expected = onCitySheet ? 'start' : 'chapter-5';
        if (
          (old && current.checkpoint !== old.checkpoint) ||
          current.checkpoint !== expected ||
          (onCitySheet && (current.volume !== 'memories-of-ice' || current.panel !== 'capustan'))
        )
          faults.push(label + ': checkpoint mismatch');
        if (
          old &&
          ['series', 'volume', 'viewport', 'pixelRatio'].some(
            (key) => String(old[key]) !== String(current[key]),
          )
        ) {
          faults.push(label + ': scenario inputs mismatch');
        }
        if (old && cameraChanged(old, current)) faults.push(label + ': camera pose mismatch');
      }
      for (const old of previous?.poses ?? []) {
        if (!capture.poses.some((current) => current.name === old.name))
          faults.push(name + '/' + dpr + '/' + old.name + ': missing capture');
      }
      const world = capture.poses.find((entry) => entry.name === 'world');
      const returned = capture.poses.find((entry) => entry.name === 'world-return');
      if (world && returned && cameraChanged(world, returned))
        faults.push(name + '/' + dpr + ': overview camera did not return');
      if (
        previous?.wheel?.length &&
        (capture.wheel?.length !== previous.wheel.length ||
          capture.wheel.some(
            (current, index) =>
              current.wheelDelta !== previous.wheel[index].wheelDelta ||
              cameraChanged(previous.wheel[index], current),
          ))
      )
        faults.push(name + '/' + dpr + ': Greenwater reversal path mismatch');
    }
  }
  return faults;
}

async function main() {
  const { values } = parseArgs({
    options: {
      build: { type: 'string', default: 'dist' },
      output: { type: 'string', default: '.review/goal2/after' },
      compare: { type: 'string' },
      quick: { type: 'boolean' },
      art: { type: 'boolean' },
      'reversal-only': { type: 'boolean' },
    },
  });
  const output = resolve(values.output);
  await mkdir(output, { recursive: true });
  const server = await serveBuild(values.build);
  let browser;
  try {
    browser = await chromium.launch({ channel: 'chrome' });
    const gpuSystem =
      process.platform === 'darwin'
        ? execFileSync('sysctl', ['-n', 'hw.model', 'hw.physicalcpu', 'hw.memsize'], { encoding: 'utf8' })
            .trim()
            .split('\n')
        : [];
    const report = {
      build: resolve(values.build),
      browser: 'Google Chrome ' + browser.version(),
      hardware: {
        architecture: arch(),
        os: process.platform + ' ' + release(),
        model: gpuSystem[0],
        physicalCores: Number(gpuSystem[1]),
        memoryBytes: Number(gpuSystem[2]),
      },
      viewports: {},
    };
    const baseline = values.compare ? JSON.parse(await readFile(values.compare, 'utf8')) : undefined;
    if (values['reversal-only']) {
      const previous = JSON.parse(await readFile(join(output, 'metrics.json'), 'utf8'));
      if (previous.build !== report.build || previous.browser !== report.browser) {
        throw new Error('Reversal refresh must use the original build and browser.');
      }
      await refreshReversals(browser, server.url, previous, output);
      previous.flags = inspectEvidence(previous, baseline);
      await writeFile(join(output, 'metrics.json'), JSON.stringify(previous, null, 2) + '\n');
      if (previous.flags.length) {
        console.warn(previous.flags.join('\n'));
        process.exitCode = 1;
      }
      return;
    }
    for (const size of values.quick ? sizes.slice(0, 1) : sizes) {
      const section = { captures: {} };
      report.viewports[size.name] = section;
      section.captures['1x'] = await visual(browser, server.url, size, 1, output, !values.quick, values.art);
      if (!values.quick) {
        section.captures['2x'] = await visual(browser, server.url, size, 2, output, false, values.art);
        section.variants = await visualVariants(browser, server.url, size, output);
        section.performance = await measure(browser, server.url, size);
      }
      report.flags = inspectEvidence(report, baseline);
      await writeFile(join(output, 'metrics.json'), JSON.stringify(report, null, 2) + '\n');
    }
    console.log('Evidence saved to ' + output);
    if (!values.quick && report.flags.length) {
      console.warn(report.flags.join('\n'));
      process.exitCode = 1;
    }
  } finally {
    await browser?.close();
    server.close();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) await main();

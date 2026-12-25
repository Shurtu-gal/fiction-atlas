import { cities } from './architecture-study.mjs';
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { strict as assert } from 'node:assert';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
// node scripts/architecture-motion.mjs <new-run> 4263 flights|returns [study ...]
const [, , run, port, action, ...wants] = process.argv;
assert(/^[a-z0-9-]+$/.test(run) && /^\d+$/.test(port) && ['flights', 'returns'].includes(action));
const root = '.review/' + run + '/' + action;
const selected = cities.filter(
  (row) => !row[4].startsWith('moon-') && (!wants.length || wants.includes(row[4])),
);
assert.ok(selected.length && wants.every((k) => selected.some((row) => row[4] === k)));
mkdirSync('.review/' + run, { recursive: true });
mkdirSync(root);

const viewport = { width: 1280, height: 800 },
  fps = 30;
const round = (n) => Number(n.toFixed(2));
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

const b = await chromium.launch({
  channel: process.env.FICTION_ATLAS_BROWSER_CHANNEL ?? 'chrome',
  args: ['--enable-precise-memory-info'],
});
const stats = [];
try {
  for (const [world, place, book, section, id] of selected) {
    const page = await b.newPage({
      viewport,
      reducedMotion: action === 'returns' ? 'reduce' : 'no-preference',
    });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 320));
    });
    await page.routeWebSocket(/.*/, () => {});
    await page.route('**/engine/renderer/world-map.ts*', async (r) => {
      const response = await r.fetch();
      await r.fulfill({
        response,
        body:
          (await response.text()) +
          '\nconst frame=WorldMap.prototype.draw; WorldMap.prototype.draw=function(t){window.m=this;return frame.call(this,t)};',
      });
    });
    await page.goto('http://127.0.0.1:' + port + '/?world=' + world);
    const ready = () => page.locator('#search:enabled').waitFor();
    await ready();
    for (const [key, value] of [
      ['#volume', book],
      ['#checkpoint', section],
    ])
      if ((await page.inputValue(key)) !== value) {
        await page.selectOption(key, value);
        await ready();
      }
    await page.evaluate(() => document.fonts.ready);
    await page.addStyleTag({
      content: '#atlas > :not(#map),#map > :not(canvas){visibility:hidden!important}',
    });
    await page.waitForFunction(() => window.m?.snapshot);
    await page.waitForTimeout(850);
    if (action === 'returns') {
      const session = await page.context().newCDPSession(page);
      const exits = [];
      for (let i = 0; i < 3; i++) {
        await page.evaluate((place) => {
          window.m.focusPanel(place);
          window.m.focusPanel(place);
        }, place);
        await page.waitForFunction(() => window.m.mode === 'terrain');
        await page.waitForLoadState('networkidle');
        await page.waitForTimeout(500);
        await page.evaluate(() => window.m.overview());
        await page.waitForFunction(() => window.m.mode === 'world' && !window.m.flight);
        await page.waitForTimeout(300);
        await session.send('HeapProfiler.collectGarbage');
        exits.push(
          await page.evaluate(() => ({
            heapMiB: Math.round(performance.memory.usedJSHeapSize / 1048576),
            ...window.m.renderer.info.memory,
          })),
        );
      }
      console.log(world, exits);
      stats.push({ world, id, exits, errors });
      writeFileSync(root + '/exits.json', JSON.stringify(stats, null, 2));
      assert.deepEqual(errors, []);
      await page.close();
      continue;
    }
    const done = await record(page);
    const data = await page.evaluate(async (place) => {
      const m = window.m;
      const step = () => new Promise((r) => requestAnimationFrame(r));
      const events = [],
        samples = [],
        stages = [];
      const snap = (label) => {
        const { render, memory } = m.renderer.info;
        stages.push({
          label,
          mode: m.mode,
          place: m.activePanel?.id,
          chapter: document.querySelector('#checkpoint').value,
          pitch: m.renderedPitch,
          yaw: m.pose.yaw,
          d: m.pose.distance,
          heapMB: Math.round(performance.memory.usedJSHeapSize / 1048576),
          ...memory,
          calls: render.calls,
          triangles: render.triangles,
        });
      };
      const run = async (label, fn) => {
        let before = performance.now();
        fn();
        do {
          await step();
          const time = performance.now();
          if (time - before > 100) events.push([label, Math.round(time - before)]);
          before = time;
        } while (m.flight);
        await step();
        await step();
        snap(label);
      };
      const ramp = async (label, n, fn) => {
        let prev = 0,
          tick = performance.now();
        for (let i = 1; i <= n; i++) {
          const t = 0.5 - 0.5 * Math.cos((i / n) * Math.PI);
          fn(t, t - prev);
          prev = t;
          await step();
          const now = performance.now();
          if (now - tick > 100) events.push([label, Math.round(now - tick)]);
          samples.push(now - tick);
          tick = now;
        }
        await step();
        await step();
        snap(label);
      };
      snap('start');
      await run('region', () => m.focusPanel(place));
      await run('approach', () => m.focusPanel(place));
      await new Promise((r) => setTimeout(r, 510));
      const d = m.pose.distance;
      await ramp('zoom', 58, (t) => m.zoom(m.pose.distance / (d * (1 - 0.32 * t))));
      await ramp('orbit', 86, (_, dt) => m.orbit(-170 * dt, -35 * dt));
      await ramp('north', 63, (_, dt) => m.orbit(170 * dt, 35 * dt));
      await run('tilt', () => m.toggleAutoTilt());
      await ramp('out', 47, (t) => m.zoom(m.pose.distance / (d * (0.68 + 0.32 * t))));
      await run('world', () => m.overview());
      await new Promise((r) => setTimeout(r, 430));
      snap('end');
      samples.sort((a, b) => a - b);
      const percentile = (fraction) => Math.round(samples[Math.floor(samples.length * fraction)]);
      return { stages, events, p50: percentile(0.5), p95: percentile(0.95) };
    }, place);
    const video = await done(root + '/' + id + '.mp4');
    const result = { world, id, video, ...data, errors };
    stats.push(result);
    writeFileSync(root + '/frames.json', JSON.stringify(stats, null, 2));
    console.log(world, id, video, data.p50, data.p95, data.events.slice(0, 5), errors);
    assert.equal(data.stages[2].place, place);
    assert.equal(data.stages[2].mode, 'terrain');
    assert.equal(data.stages.at(-1).mode, 'world');
    assert(data.stages.every((s) => s.chapter === section));
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await b.close();
}

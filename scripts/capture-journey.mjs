import { chromium } from 'playwright';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const origin = process.argv[2] ?? 'http://127.0.0.1:4173/';
const output = resolve(process.argv[3] ?? '.review/terrain-after');
await mkdir(output, { recursive: true });

const holds = (ms) => new Promise((done) => setTimeout(done, ms));
const shots = [
  { name: 'desktop', width: 1440, height: 920 },
  { name: 'split', width: 680, height: 870 },
];
const launches = [
  { checkpoint: 'chapter-1', area: 'itko-kan', place: 'old-kan-road', key: 'coast' },
  { checkpoint: 'chapter-5', area: 'darujhistan', place: 'majesty-hill', key: 'waterfront' },
];

async function startRecording(page, viewport) {
  const framesDir = await mkdtemp(join(tmpdir(), 'atlas-frames-'));
  const session = await page.context().newCDPSession(page);
  const frames = [];
  session.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
    void session.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
    const file = 'frame-' + String(frames.length).padStart(5, '0') + '.jpg';
    frames.push({
      file,
      timestamp: metadata.timestamp ?? Date.now() / 1000,
      saved: writeFile(join(framesDir, file), Buffer.from(data, 'base64')),
    });
  });
  await session.send('Page.startScreencast', {
    format: 'jpeg',
    quality: 89,
    everyNthFrame: 1,
    maxWidth: viewport.width,
    maxHeight: viewport.height,
  });
  return async (destination) => {
    try {
      await session.send('Page.stopScreencast');
      await Promise.all(frames.map(({ saved }) => saved));
      if (frames.length < 12) throw new Error('The browser captured too few frames');
      const manifest = frames
        .map(({ file, timestamp }, i) => {
          const seconds = Math.max(1 / 60, (frames[i + 1]?.timestamp ?? timestamp + 0.45) - timestamp);
          return "file '" + file + "'\nduration " + seconds.toFixed(4);
        })
        .concat("file '" + frames[frames.length - 1].file + "'")
        .join('\n');
      await writeFile(join(framesDir, 'frames.txt'), manifest);
      const rendered = spawnSync(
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
        { cwd: framesDir, encoding: 'utf8' },
      );
      if (rendered.status !== 0) throw new Error(rendered.stderr || 'ffmpeg failed');
      return frames.length;
    } finally {
      await session.detach().catch(() => {});
      await rm(framesDir, { recursive: true, force: true });
    }
  };
}

const browser = await chromium.launch({ channel: 'chrome' });
try {
  for (const viewport of shots) {
    const page = await browser.newPage({ viewport: { width: viewport.width, height: viewport.height } });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error' && /THREE\.WebGL|shader error|WebGLProgram/i.test(message.text())) {
        errors.push(message.text());
      }
    });
    await page.goto(origin);
    await page.locator('#map canvas').waitFor();
    await page.locator('#search:enabled').waitFor();
    await holds(300);
    await page.screenshot({ path: join(output, viewport.name + '-world.png') });
    const finalizeVideo = await startRecording(page, viewport);
    const stage = page.locator('#map');
    for (const step of launches) {
      await page.locator('#checkpoint').selectOption(step.checkpoint);
      const anchor = stage.locator('[data-map-panel="' + step.area + '"]');
      await anchor.waitFor({ state: 'visible' });
      await holds(360);
      await anchor.click();
      await page.waitForFunction(
        () => document.querySelector('#map')?.getAttribute('data-view') === 'region',
      );
      await holds(800);
      await page.screenshot({ path: join(output, viewport.name + '-' + step.key + '-regional.png') });
      await anchor.click();
      await page.waitForFunction(
        () => Number(document.querySelector('#map')?.getAttribute('data-pitch')) > 42,
      );
      await holds(560);
      await stage.locator('[data-map-marker="' + step.place + '"]').waitFor({ state: 'visible' });
      await page.screenshot({ path: join(output, viewport.name + '-' + step.key + '-terrain.png') });
      await page.getByRole('button', { name: 'Return to overview' }).click();
      await page.waitForFunction(
        () => Number(document.querySelector('#map')?.getAttribute('data-pitch')) === 0,
      );
      await holds(650);
    }
    const frames = await finalizeVideo(join(output, viewport.name + '-journey.mp4'));
    if (errors.length) throw new Error(errors.join('\n'));
    console.log(viewport.name + ' completed with ' + frames + ' captured frames.');
    await page.close();
  }
} finally {
  await browser.close();
}

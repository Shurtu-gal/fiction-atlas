import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const port = Number(process.env.FICTION_ATLAS_TRIAL_PORT ?? 4176);
const origin = (offset) => 'http://127.0.0.1:' + (port + offset);
const resultPath = resolve(process.env.FICTION_ATLAS_TRIAL_RESULT
  ?? fileURLToPath(new URL('../.review/world-reader-result.json', import.meta.url)));
const harness = await readFile(new URL('world-trial.html', import.meta.url), 'utf8');
const fileTypes = {
  '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
};
const checkpoint = '/checkpoints/malazan/chapter-1.json';
const sequence = [
  ['gerrom', 'A'], ['mouse-quarter', 'B'], ['gerrom', 'B'], ['mouse-quarter', 'A'], ['coast-terrain', 'B'],
];

const builds = await Promise.all(['./world-v2/', '../dist/'].map(async (folder, index) => {
  const files = new URL(folder, import.meta.url);
  const html = await readFile(new URL('index.html', files), 'utf8');
  const asset = html.match(/src="\/(assets\/[\w.-]+\.js)"/)?.[1];
  if (!asset) throw new Error('Missing atlas JavaScript bundle in ' + folder);
  const assetPaths = Array.from(html.matchAll(/(?:src|href)="(\/assets\/[\w.-]+)"/g), ([, path]) => path);
  if (index === 1) assetPaths.push('/landscapes.json');
  const resources = new Map(await Promise.all([...assetPaths, checkpoint].map(async (path) => [
    path, await readFile(new URL('.' + path, files)),
  ])));
  return {
    map: index === 0 ? 'A' : 'B', resources, html, asset,
    origin: origin(index + 1),
    bundleHash: createHash('sha256').update(resources.get('/' + asset)).digest('hex'),
    checkpointHash: createHash('sha256').update(resources.get(checkpoint)).digest('hex'),
  };
}));

const bridge = `<script>
localStorage.setItem('fiction-atlas:malazan:checkpoint', 'chapter-1');
localStorage.setItem('fiction-atlas:malazan:volume', 'gardens-of-the-moon');
localStorage.setItem('fiction-atlas:malazan:clouds', 'off');
window.addEventListener('DOMContentLoaded', () => {
  const volume = document.querySelector('#volume');
  if (volume) volume.disabled = true;
  const picker = document.querySelector('#checkpoint');
  const search = document.querySelector('#search');
  const map = document.querySelector('#map');
  const round = new URLSearchParams(location.search).get('round');
  picker.disabled = true;
  picker.title = 'This comparison uses the same reading checkpoint in both maps';
  let previous;
  const report = () => {
    if (search.disabled || !map.querySelector('canvas')) return;
    const view = map.dataset.view;
    if (view === 'world' && Number(map.dataset.pitch) > .5) return;
    if (view === previous) return;
    previous = view;
    parent.postMessage({ trial: 'malazan-map', round, view }, ${JSON.stringify(origin(0))});
  };
  const changes = new MutationObserver(report);
  changes.observe(search, { attributes: true, attributeFilter: ['disabled'] });
  changes.observe(map, { attributes: true, attributeFilter: ['data-view', 'data-pitch'], childList: true });
  report();
});
</script>`;

async function serveMap(build, request, response) {
  const path = new URL(request.url ?? '/', build.origin).pathname;
  if (request.method !== 'GET') return response.writeHead(405).end();
  if (path === '/' || path === '/index.html') {
    response.setHeader('Content-Type', fileTypes['.html']);
    response.setHeader('Content-Security-Policy', "frame-ancestors " + origin(0));
    return response.end(build.html.replace('</head>', bridge + '</head>'));
  }
  const body = build.resources.get(path);
  if (!body) return response.writeHead(404).end();
  response.setHeader('Content-Type', fileTypes[extname(path)] ?? 'application/octet-stream');
  return response.end(body);
}

function validResult(value) {
  return Array.isArray(value) && value.length === sequence.length && value.every((item, index) => {
    const [task, map] = sequence[index];
    if (item?.task !== task || item.map !== map || typeof item.answer !== 'string'
      || !item.answer.trim() || item.answer.length > 1500) return false;
    if (index < 4) return Number.isFinite(item.seconds) && item.seconds >= 0;
    return item.seconds === null && typeof item.reachedTerrain === 'boolean'
      && typeof item.returnedToWorld === 'boolean' && (!item.returnedToWorld || item.reachedTerrain);
  });
}

async function serveTrial(request, response) {
  const path = new URL(request.url ?? '/', origin(0)).pathname;
  if (request.method === 'GET' && (path === '/' || path === '/reader-trial')) {
    response.setHeader('Content-Type', fileTypes['.html']);
    return response.end(harness.replace('[] /* MAP_ORIGINS */', JSON.stringify(builds.map(({ origin }) => origin))));
  }
  if (request.method !== 'POST' || path !== '/trial-result') return response.writeHead(404).end();
  if (request.headers.origin !== origin(0)) return response.writeHead(403).end();
  let body = '';
  for await (const chunk of request) {
    body += chunk;
    if (body.length > 12000) return response.writeHead(413).end();
  }
  const results = JSON.parse(body);
  if (!validResult(results)) return response.writeHead(400).end('Incomplete reader trial');
  await mkdir(dirname(resultPath), { recursive: true });
  const payload = {
    savedAt: new Date().toISOString(), checkpoint: 'chapter-1',
    builds: builds.map(({ map, asset, bundleHash, checkpointHash }) => ({ map, asset, bundleHash, checkpointHash })),
    results,
  };
  await writeFile(resultPath, JSON.stringify(payload, null, 2) + '\n', { flag: 'wx' });
  response.writeHead(204).end();
}

const serve = (offset, handler) => createServer(async (request, response) => {
  response.setHeader('Cache-Control', 'no-store');
  response.setHeader('X-Content-Type-Options', 'nosniff');
  try {
    await handler(request, response);
  } catch (error) {
    const status = error?.code === 'ENOENT' ? 404 : error?.code === 'EEXIST' ? 409 : error instanceof SyntaxError ? 400 : 500;
    response.writeHead(status).end(status === 409 ? 'A reader trial has already been saved.' : 'The request could not be completed.');
  }
}).listen(port + offset, '127.0.0.1');

serve(0, serveTrial);
for (const [index, build] of builds.entries()) serve(index + 1, (request, response) => serveMap(build, request, response));
console.log('Reader trial: ' + origin(0) + '/reader-trial');

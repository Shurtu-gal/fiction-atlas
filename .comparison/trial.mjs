import { createServer } from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const serverURL = 'http://127.0.0.1:4175';
const folder = new URL('./pilot/', import.meta.url);
const trial = new URL('./trial.html', import.meta.url);
const mime = {
  '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
};

createServer(async (request, response) => {
  const url = new URL(request.url ?? '/', serverURL);
  response.setHeader('Cache-Control', 'no-store');
  if (request.method === 'POST' && url.pathname === '/trial-result' && request.headers.origin === serverURL) {
    try {
      let body = '';
      for await (const chunk of request) {
        body += chunk;
        if (body.length > 12000) throw new Error('Too much data');
      }
      const entries = JSON.parse(body);
      if (!Array.isArray(entries) || entries.length !== 5 || !entries.every((item) =>
        typeof item?.answer === 'string' && item.answer.trim().length > 0
          && typeof item.seconds === 'number' && Number.isFinite(item.seconds) && item.seconds >= 0)) {
        throw new Error('Incomplete trial');
      }
      await writeFile(new URL('./reader-trial-result.json', import.meta.url), JSON.stringify(entries, null, 2));
      response.writeHead(204).end();
    } catch {
      response.writeHead(400).end('Could not save results');
    }
    return;
  }
  if (request.method !== 'GET') {
    response.writeHead(405).end();
    return;
  }
  try {
    const target = url.pathname === '/reader-trial'
      ? trial
      : new URL('.' + (url.pathname === '/' ? '/index.html' : url.pathname), folder);
    if (target !== trial && !target.href.startsWith(folder.href)) {
      response.writeHead(404).end();
      return;
    }
    response.setHeader('Content-Type', mime[extname(fileURLToPath(target))] ?? 'application/octet-stream');
    response.end(await readFile(target));
  } catch {
    response.writeHead(404).end('Page not found');
  }
}).listen(4175, '127.0.0.1', () => console.log('Reader trial: ' + serverURL + '/reader-trial'));

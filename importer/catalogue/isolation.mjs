// Run at the project root after the reader build. Never serve the catalogue over HTTP.
import { createServer } from 'vite';
import { execFileSync } from 'node:child_process';
import { readFile, readdir, writeFile, unlink, mkdir } from 'node:fs/promises';
import { createHash, randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
const key = randomUUID() + '.txt';
const probe = 'research/' + key;
const scratch = '.review/goal1/' + key;
const inventory = JSON.parse(await readFile('research/inventory.json', 'utf8'));
const probes = [
  probe,
  probe + '?raw',
  'research/index.html',
  'research/archive.js',
  'research/inventory.json',
  'research/' + inventory.records.find((r) => r.image).image,
  'research/' + inventory.records.find((r) => r.status === 'Saved artwork').image,
  'research/' + inventory.records.find((r) => r.status === 'Board or album').image,
  'research/portable/Fiction-Atlas-Research.zip',
  '@fs/' + resolve(probe),
  scratch,
  scratch + '?raw',
];
const marker = 'archive-only-' + randomUUID();
const privateImages = new Set(inventory.records.filter((r) => r.image).map((r) => r.sha256));
assert.equal(git('ls-files', '--', 'research/'), '');
assert.equal(git('check-ignore', probe), probe);
const created = [];
let server;
try {
  await mkdir('.review/goal1', { recursive: true });
  for (const file of [probe, scratch]) {
    await writeFile(file, marker, { flag: 'wx' });
    created.push(file);
  }
  server = await createServer({
    logLevel: 'silent',
    server: { host: '127.0.0.1', port: 0, strictPort: false, open: false },
  });
  await server.listen();
  const origin = server.resolvedUrls.local[0];
  assert.equal((await fetch(origin)).status, 200);
  for (const path of probes) {
    const res = await fetch(new URL(path, origin));
    const content = await res.text();
    assert(!content.includes(marker));
    assert([403, 404].includes(res.status), path + ' returned ' + res.status);
  }
} finally {
  await server?.close();
  await Promise.all(created.map((path) => unlink(path)));
}
const files = await readdir('dist', { recursive: true, withFileTypes: true });
assert(files.some((e) => e.name === 'index.html'));
let count = 0;
for (const file of files) {
  assert(!['research', 'archive.js', 'inventory.json', 'shelf.js', 'shelf.css'].includes(file.name));
  if (!file.isFile()) continue;
  const bytes = await readFile(resolve(file.parentPath, file.name));
  assert(!privateImages.has(createHash('sha256').update(bytes).digest('hex')), file.name);
  for (const token of [
    'window.ARCHIVE = ',
    'research/inventory.json',
    'research/INDEPENDENT-REVIEW.md',
    'View research with spoilers',
  ]) {
    assert(!bytes.includes(token), file.name);
  }
  count++;
}
console.log(
  'Git excludes the archive. Reader denied all ' +
    probes.length +
    ' private paths. Checked ' +
    count +
    ' production files for catalogue code and private image matches.',
);

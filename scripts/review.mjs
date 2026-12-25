// Render two local Git revisions with the same capture driver and dependencies.
// Example: npm run review -- wall-pass v3-multiseries HEAD wall towerB road
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createServer } from 'vite';
import { capture, selectStudies } from './architecture-study.mjs';

const [name, from, to, scope = 'draft', ...selected] = process.argv.slice(2);
assert(
  name && /^[a-z0-9-]+$/.test(name) && from && to,
  'Usage: npm run review -- <new-name> <before-ref> <after-ref> [draft|wall|cities|quick|pilots|releases] [studies...]',
);
selectStudies(scope, selected);
const folder = join('.review', name);
const sides = ['before', 'after'].map((side, i) => ({
  side,
  run: name + '-' + side,
  commit: execFileSync('git', ['rev-parse', '--verify', '--end-of-options', [from, to][i] + '^{commit}'], {
    encoding: 'utf8',
  }).trim(),
}));
for (const { run } of sides) assert(!existsSync(join('.review', run)), 'Capture already exists: ' + run);
mkdirSync('.review', { recursive: true });
mkdirSync(folder);
writeFileSync(
  join(folder, 'revisions.json'),
  JSON.stringify({ scope, selected, sides, node: process.version }, null, 2),
  { flag: 'wx' },
);
for (const { side, run, commit } of sides) {
  console.log(side, commit);
  const scratch = mkdtempSync(join(tmpdir(), 'atlas-review-'));
  const root = join(scratch, 'atlas');
  let server;
  try {
    mkdirSync(root);
    const archive = join(scratch, 'source.tar');
    execFileSync('git', ['archive', '--format=tar', '-o', archive, commit]);
    execFileSync('tar', ['-xf', archive, '-C', root]);
    symlinkSync(resolve('node_modules'), join(root, 'node_modules'), 'junction');
    execFileSync(process.execPath, ['scripts/build-snapshots.ts'], { cwd: root, stdio: 'inherit' });
    server = await createServer({
      root,
      cacheDir: join(scratch, 'vite'),
      server: { host: '127.0.0.1', port: 0, open: false },
    });
    await server.listen();
    await capture(run, String(server.httpServer.address().port), scope, ...selected);
  } finally {
    await server?.close();
    // Only the generated temporary tree is disposable. Keep even partial captures.
    rmSync(scratch, { recursive: true, force: true });
  }
}
execFileSync(
  process.execPath,
  ['scripts/architecture-gallery.mjs', ...sides.map((s) => s.run), join(folder, 'index.html')],
  { stdio: 'inherit' },
);
execFileSync(process.execPath, ['scripts/check-review.mjs', name], { stdio: 'inherit' });

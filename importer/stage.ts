import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { homedir } from 'node:os';
import { relative, resolve, isAbsolute } from 'node:path';
import { existsSync, realpathSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { catalog, digest, read, root, write } from './files.ts';
import { verifyEdition } from './evidence.ts';
import { compileEdition } from './sheet-fit.ts';
import type { Review, Inventory, Approval } from './model.ts';

const [, , id, mode = '--stage'] = process.argv;
assert.ok(
  id && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) && ['--stage', '--check', '--promote'].includes(mode),
  'Usage: node importer/stage.ts SERIES [--stage|--check|--promote]',
);
const folder = 'series/' + id + '/';
const review = read<Review>(folder + 'review.json');
assert.equal(id, review.id);
const books = realpathSync(process.env.ATLAS_BOOKS ?? resolve(homedir(), 'Books'));
const staging = '.review/import/' + id + '/';
const editions = review.volumes.map(({ epub, id: volume }, i) => {
  const file = realpathSync(resolve(books, epub));
  const local = relative(books, file);
  assert.ok(
    !isAbsolute(epub) && !local.startsWith('..') && local.endsWith('.epub'),
    'Edition outside library',
  );
  const inventory = JSON.parse(
    execFileSync('python3', [root + 'importer/scan.py', file, '--inspect'], {
      encoding: 'utf8',
      maxBuffer: 12 * 1024 * 1024,
    }),
  ) as Inventory;
  const ref = verifyEdition(review, i, inventory);
  if (mode !== '--check') write(staging + 'inventory/' + volume + '.json', inventory, true);
  return ref;
});
const approval: Approval = { version: 1, review: digest(review), editions };
const output = compileEdition(review);
const old = existsSync(root + folder + 'approval.json')
  ? read<Approval>(folder + 'approval.json')
  : undefined;
if (mode === '--check') {
  assert.deepEqual(approval, old, 'Review or edition changed. Compare with the staged candidate.');
} else if (mode === '--stage') {
  for (const [name, data] of output) write(staging + 'public/' + name, data);
  write(staging + 'approval.json', approval, true);
  console.log('Edition or review changed', !isDeepStrictEqual(old, approval));
  console.log('Private candidate', staging);
} else {
  assert.deepEqual(
    approval,
    read(staging + 'approval.json'),
    'Stage again before promoting a changed edition or review',
  );
  for (const [name, data] of output)
    assert.deepEqual(data, read(staging + 'public/' + name), 'Staged output differs · ' + name);
  const volumes = catalog();
  const item = volumes.find((row) => row.id === id);
  if (item) item.title = review.title;
  else volumes.push({ id, title: review.title });
  write(folder + 'approval.json', approval, true);
  write('series/library.json', volumes, true);
}
console.log(
  mode,
  id,
  editions.length,
  'editions,',
  output.size - 2,
  'checkpoints,',
  review.places.length,
  'places,',
  review.events.length,
  'observations',
);

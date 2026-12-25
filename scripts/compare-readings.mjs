import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isDeepStrictEqual as equal } from 'node:util';

const [, , before, after, mode, series] = process.argv;
if (series && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(series)) throw new Error('Invalid series');
if (mode && mode !== '--story' && mode !== '--exact') throw new Error('Unknown comparison mode');
const chartDeltas = { names: 0, index: 0, priorDiscovery: 0 };
if (!before || !after) throw new Error('Pass two checkpoint directories');
const index = (dir) =>
  new Map(
    readdirSync(dir, { recursive: true })
      .filter((p) => p.endsWith('.json') && (!series || p.startsWith(series + '/')))
      .map((path) => {
        const data = JSON.parse(readFileSync(join(dir, path), 'utf8'));
        return [path, data];
      }),
  );
const a = index(before),
  b = index(after);
let matches = 0;
for (const path of new Set([...a.keys(), ...b.keys()])) {
  const prev = a.get(path),
    next = b.get(path);
  // Opt in only for art and plate changes. Keep the default test strict.
  if (mode === '--story' && prev?.reading && next?.reading) {
    for (const key of Object.keys(chartDeltas)) {
      if (!equal(prev.reading[key], next.reading[key])) chartDeltas[key]++;
      delete prev.reading[key];
      delete next.reading[key];
    }
  }
  if (equal(prev, next)) {
    matches++;
    continue;
  }
  const fields = (x, y) =>
    [...new Set([...Object.keys(x), ...Object.keys(y)])].filter((k) => !equal(x[k], y[k]));
  console.error(
    path,
    !prev
      ? 'new'
      : !next
        ? 'missing'
        : fields(prev, next)
            .flatMap((k) =>
              k === 'reading' && prev.reading && next.reading
                ? fields(prev.reading, next.reading).map((f) => 'reading.' + f)
                : k,
            )
            .join(', '),
  );
  process.exitCode = 1;
}
if (!matches) throw new Error('No matching reading positions');
if (mode === '--story') {
  console.log(matches + ' matching story layers and reading records from ' + a.size + ' originals');
  console.log('Chart changes requiring a separate plate review', chartDeltas);
} else console.log(matches + ' identical reading positions from ' + a.size + ' originals');
const readTerrain = (base) =>
  JSON.parse(
    readFileSync(
      join(base, series && series !== 'malazan' ? '../landscapes/' + series + '.json' : '../landscapes.json'),
      'utf8',
    ),
  );
const oldSheets = readTerrain(before),
  newSheets = readTerrain(after);
if (!equal(oldSheets, newSheets)) {
  if (mode !== '--story') throw new Error('Physical sheets differ');
  console.log(
    'Changed physical sheets',
    [...new Set([...Object.keys(oldSheets), ...Object.keys(newSheets)])].filter(
      (id) => !equal(oldSheets[id], newSheets[id]),
    ),
  );
} else console.log('Permanent geography matches');

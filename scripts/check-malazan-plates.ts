// Compare a geographic revision with the preserved Goal 2B build.
import { strict as assert } from 'node:assert';
import { readFileSync, readdirSync } from 'node:fs';
import { isDeepStrictEqual as equal } from 'node:util';
import { along } from '../engine/reading/chart-names.ts';
import { northNames } from '../series/malazan/labels-north.ts';
import { library } from '../series/malazan/library.ts';
import { preparePlans } from '../series/malazan/scene/city-plans.ts';

const [, , original = '.review/goal2b/verified-build', current = 'dist'] = process.argv;
function entries(build: string) {
  return readdirSync(build + '/checkpoints/malazan', { recursive: true, encoding: 'utf8' })
    .filter((p) => p.endsWith('.json'))
    .sort();
}
const files = entries(original);
assert.equal(files.length, 273);
assert.deepEqual(entries(current), files);
const chartChanges = new Map<string, number>();
const count = (key: string) => chartChanges.set(key, 1 + (chartChanges.get(key) ?? 0));
for (const file of files) {
  const [book, section] = (file.includes('/') ? file : library[0].id + '/' + file).slice(0, -5).split('/');
  const index = library.findIndex((b) => b.id === book);
  assert.ok(index >= 0);
  const load = (dir: string) => JSON.parse(readFileSync(dir + '/checkpoints/malazan/' + file, 'utf8'));
  const before = load(original),
    after = load(current);
  // These three indexes are independently checked against the plate register.
  for (const key of ['names', 'index', 'priorDiscovery']) {
    if (!equal(before.reading[key], after.reading[key])) count(key);
    delete before.reading[key];
    delete after.reading[key];
  }
  for (const id of ['sekala-river', 'vathar-river']) {
    const i = before.panels.findIndex((p: { id: string }) => p.id === id);
    if (i < 0) continue;
    const anchor = after.panels[i].anchor;
    if (equal(before.panels[i].anchor, anchor)) continue;
    const guide = northNames.find((n) => n.id === id)!;
    assert.deepEqual(anchor.at, along(guide.path, 0.5), id + ' moved away from the corrected channel');
    assert.equal(
      anchor.radius,
      Math.max(2, ...guide.path.map(([x, z]) => Math.hypot(x - anchor.at[0], z - anchor.at[1]))),
    );
    before.panels[i].anchor.at = anchor.at;
    before.panels[i].anchor.radius = anchor.radius;
    count(id);
  }
  assert.deepEqual(after, before, file);
  const plans = preparePlans(
    ['coral', 'unta'].map((id) => ({ id, name: id, terrain: [] })),
    book,
    section,
  );
  const hasInset =
    index > 7 ||
    (index === 7 && (/^chapter-/.test(section) ? Number(section.slice(8)) >= 8 : section === 'epilogue'));
  assert.equal(plans[2]?.id, hasInset ? 'kharkanas' : undefined, file);
  assert.equal(plans[2]?.anchor, undefined, file);
  assert.equal(plans[0].plan?.edition, index >= 7 ? 'later' : undefined, file);
  const sky = index > 1 || (index === 1 && section !== 'start');
  const gardens = index >= 1 || (section !== 'prologue' && section !== 'start');
  assert.equal(plans[1].plan?.edition, sky ? 'skyline' : gardens ? 'estates' : undefined, file);
}
console.log(
  files.length,
  'positions compared, plan gates checked. Map changes by field or corrected river',
  Object.fromEntries(chartChanges),
);

import test from 'node:test';
import assert from 'node:assert/strict';
// @ts-expect-error Plain JS review tool, outside the reader bundle.
import { cities, compareFrames, pilots, selectStudies } from '../scripts/review/study.mjs';

test('the extended review separates four supported sightings and covers every world beyond the pilots', () => {
  assert.equal(new Set(cities.map((r: string[]) => r[4])).size, cities.length);
  for (const [world] of pilots.slice(0, 4))
    assert(cities.filter((r: string[]) => r[0] === world).length >= 3);
  const sightings = cities.filter((r: string[]) => r[4].startsWith('moon-'));
  assert.equal(sightings.length, 4);
  assert.equal(new Set(sightings.map((r: string[]) => r.slice(1, 4).join('/'))).size, 4);
});

test('pilot review covers all worlds and includes the preceding release states', () => {
  assert.equal(new Set(pilots.slice(0, 4).map(([id]: string[]) => id)).size, 4);
  for (const [id, place] of pilots.slice(0, 4)) {
    assert(pilots.some(([w, p, , s]: string[]) => w === id && place === p && s === 'start'));
  }
  assert.equal(new Set(pilots.map((row: string[]) => row[4])).size, pilots.length);
});

test('a comparison fails on checkpoint, framing or render-layer drift, not changed triangle count', () => {
  const shot = {
    world: 'example',
    place: 'quay',
    activePanel: 'quay',
    book: 'one',
    section: 'start',
    form: 'site',
    scale: 0.12,
    width: 680,
    height: 800,
    dpr: 1,
    name: 'a',
    layer: 'plain',
    angle: 'approach',
    mode: 'terrain',
    pose: { yaw: 0, pitch: 0.8 },
  };
  const other = { ...shot, name: 'b' };
  compareFrames([shot, other], [other, { ...shot, triangles: 42 }]);
  for (const k of Object.keys(shot)) assert.throws(() => compareFrames([shot], [{ ...shot, [k]: false }]));
  assert.throws(() => compareFrames([shot, other], [shot, shot]));
  assert.throws(() => compareFrames([shot, other], [shot]));
  assert.throws(() => compareFrames([], []));
});

test('review scopes reject misspelled selections instead of quietly dropping a view', () => {
  assert.equal(selectStudies('wall', ['towerB', 'hamlet', 'northB'])[0][1], 'castle-black');
  assert.throws(() => selectStudies('wall', ['towerB', 'towr']));
  assert.throws(() => selectStudies('draft', ['winter', 'wrong']));
  assert.equal(selectStudies('draft', ['city', 'loft', 'white', 'winter']).length, 4);
});

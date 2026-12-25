import { checkpointsFor } from '../engine/reading/reading.ts';
import { isSnapshot, fileFor } from '../series/malazan/checkpoints.ts';
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import type { Snapshot } from '../engine/series/atlas-types.ts';
import { library } from '../series/malazan/library.ts';

const book = library[0],
  steps = checkpointsFor(book);
function read(id: string): Snapshot {
  return JSON.parse(readFileSync('public/' + fileFor(book, id), 'utf8'));
}

test('a prior sighting links only to its own confirmed area', () => {
  const state = read('chapter-11');
  const person = state.entries.find((e) => e.name === 'Ganoes Paran')!;
  assert.equal(person.area, 'rhivi-plain');
  const past = person.references.find((r) => r.sighting === 'earlier' && r.area === 'pale');
  assert.ok(past);
  assert.ok(state.panels.some((p) => p.id === past.area));
  assert.ok(!person.references.some((r) => r.certainty === 'reported' && r.area));
  assert.ok(!read('chapter-1').entries.some((e) => e.references.some((r) => r.area === 'pale')));
  assert.ok(isSnapshot(state, state.checkpoint, steps, book.id));
  past.area = 'not-a-visible-area';
  assert.ok(!isSnapshot(state, state.checkpoint, steps, book.id));
});

import { checkpointsFor, makeReading } from '../engine/reading/reading.ts';
import { fileFor, isReading } from '../series/malazan/checkpoints.ts';
import assert from 'node:assert/strict';
import test from 'node:test';
import { library } from '../series/malazan/library.ts';
import { platesByBook } from '../series/malazan/plate-index.ts';
import { geography } from '../series/malazan/geography.ts';

test('the 273 positions follow the omnibus, including both different endings', () => {
  const positions = library.map(checkpointsFor);
  assert.deepEqual(
    positions.map((c) => c.length),
    [27, 27, 28, 29, 28, 27, 27, 27, 26, 27],
  );
  assert.equal(positions[8].at(-1)?.id, 'chapter-24');
  assert.deepEqual(positions[0][14], { id: 'chapter-13', completed: 'Chapter 13' });
  assert.deepEqual(positions[0][15], { id: 'chapter-14', completed: 'Chapter 14' });
  assert.equal(positions[9][0].completed, 'Not started');
  assert.equal(positions[9].at(-2)?.completed, 'Epilogue I');
  assert.equal(positions[9].at(-1)?.completed, 'Epilogue II');
  const paths = positions.flatMap((list, i) => list.map((c) => fileFor(library[i], c.id)));
  assert.equal(new Set(paths).size, 273);
  assert.equal(paths[2], 'checkpoints/malazan/chapter-1.json');
  assert.equal(platesByBook.length, library.length);
  assert.equal(platesByBook.flat().length, 20);
  for (const [i, plates] of platesByBook.entries())
    for (const plate of plates) {
      assert.ok(plate.reference.startsWith(library[i].title));
      for (const id of plate.places)
        assert.ok(
          geography.some((p) => p.id === id),
          id,
        );
    }
});

test('a volume cannot receive a namesake chapter, future mention or place from another book', () => {
  const [first, second] = library;
  const mentions = [{ place: 'malaz-city', section: 'prologue', paragraph: 1 }];
  const start = makeReading(first, 'start', platesByBook[0], mentions);
  const next = makeReading(first, 'prologue', platesByBook[0], mentions);
  assert.deepEqual(start.mentions, []);
  assert.deepEqual(next.mentions, mentions);
  assert.ok(isReading(next, first, 'prologue'));
  assert.equal(isReading(next, second, 'prologue'), false);
  assert.ok(!isReading({ ...start, mentions }, first, 'start'));
  assert.ok(!isReading({ ...next, plates: platesByBook[1] }, first, 'prologue'));
  assert.ok(!isReading({ ...next, mentions: [{ ...mentions[0], place: 'unknown' }] }, first, 'prologue'));
});

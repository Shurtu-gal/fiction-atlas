import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { frameFor } from '../engine/camera/frame.ts';

test('the shared engine has no source dependency on a world, app shell or test pack', () => {
  for (const path of readdirSync('engine', { recursive: true, encoding: 'utf8' }).filter((p) =>
    p.endsWith('.ts'),
  )) {
    const code = readFileSync('engine/' + path, 'utf8');
    assert.doesNotMatch(
      code,
      /malazan|darujhistan|itko-kan|lake-azur|letheras|estuary|middle-earth|mordor|orodruin|brandywine|asoiaf|white-knife|inheritance|[.][.](?:\/[.][.])+\/(?:series|reader|tests)\//i,
      path,
    );
  }
});

test('the illustrated chart keeps local coordinates reversible and independent of the world extent', () => {
  const frame = frameFor([-80, -30, 80, 50]);
  assert.deepEqual(frame.toChart([-80, -30]), [0, 0]);
  assert.deepEqual(frame.toChart([0, 10]), [500, 300]);
  assert.deepEqual(frame.fromChart(frame.toChart([-16, 20])), [-16, 20]);
  assert.throws(() => frameFor([1, 1, 1, 1]));
});

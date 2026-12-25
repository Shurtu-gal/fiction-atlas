import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { Box3, Mesh } from 'three';
import type { MapLandmark } from '../engine/series/atlas-types.ts';
import { validateSnapshot } from '../engine/reading/checkpoint.ts';
import { checkpointsFor } from '../engine/reading/reading.ts';
import { buildSnapshot } from '../engine/reading/snapshots.ts';
import { compileStory, type StoryRows } from '../series/malazan/compile-story.ts';
import { library } from '../series/malazan/library.ts';
import { data } from '../series/malazan/facts.ts';
import { geography } from '../series/malazan/geography.ts';
import { malazan } from '../series/malazan/series.ts';
import { landmarkObservations } from '../series/malazan/scene/landmark-observations.ts';
import { buildMoonsSpawn } from '../series/malazan/scene/moons-spawn.ts';
import gardens from '../series/malazan/story/01.json' with { type: 'json' };
import ice from '../series/malazan/story/03.json' with { type: 'json' };

const [first, , third] = library;
const bookOne = compileStory(first, gardens as StoryRows, data).data;
const bookThree = compileStory(third, ice as StoryRows).data;
const firstBook = (id: string) => landmarkObservations(first.id, buildSnapshot(bookOne, id));
const thirdBook = (id: string) => landmarkObservations(third.id, buildSnapshot(bookThree, id));
const anchor = (id: string) => geography.find((p) => p.id === id)!.at;

test('Moon’s Spawn plots only chartable eyewitness observations in their own checkpoints', () => {
  for (const id of ['start', 'chapter-1', 'chapter-3', 'chapter-6', 'chapter-19', 'epilogue']) {
    assert.deepEqual(firstBook(id), [], id);
  }
  for (const id of ['chapter-3', 'chapter-5', 'chapter-15', 'chapter-24', 'epilogue']) {
    assert.deepEqual(thirdBook(id), [], id);
  }

  const [pale] = firstBook('chapter-2');
  const [daru] = firstBook('chapter-23');
  const [west] = firstBook('chapter-24');
  const [coral] = thirdBook('chapter-25');
  assert.equal(pale.model, 'moons-spawn');
  assert.ok(pale.at[1] > anchor('pale')[1] && pale.at[1] < anchor('darujhistan')[1]);
  assert.ok(Math.hypot(daru.at[0] - anchor('darujhistan')[0], daru.at[1] - anchor('darujhistan')[1]) < 3);
  assert.ok(west.at[0] < anchor('darujhistan')[0]);
  assert.ok(Math.hypot(coral.at[0] - anchor('coral')[0], coral.at[1] - anchor('coral')[1]) < 2);
  assert.equal(coral.source.paragraph, 542);
  assert.deepEqual(firstBook('chapter-1'), [], 'rewind does not inherit a later place');
});

test('a report or a source outside the checkpoint cannot supply a model', () => {
  const scene = buildSnapshot(bookOne, 'chapter-2');
  const positions = checkpointsFor(first);
  const landmarks = landmarkObservations(first.id, scene);
  assert.ok(validateSnapshot(malazan.legacy, { ...scene, landmarks }, scene.checkpoint, positions, first.id));
  const previous = buildSnapshot(bookOne, 'chapter-1');
  assert.equal(
    validateSnapshot(malazan.legacy, { ...previous, landmarks }, previous.checkpoint, positions, first.id),
    false,
  );
  const invalid: MapLandmark = { ...landmarks[0], at: [1001, 230] };
  assert.equal(
    validateSnapshot(
      malazan.legacy,
      { ...scene, landmarks: [invalid] },
      scene.checkpoint,
      positions,
      first.id,
    ),
    false,
  );
  const report = {
    ...scene,
    entries: scene.entries.map((e) =>
      e.id === 'moons-spawn-departure'
        ? { ...e, references: e.references.map((r) => ({ ...r, certainty: 'reported' as const })) }
        : e,
    ),
  };
  assert.deepEqual(landmarkObservations(first.id, report), []);
});

test('the citadel stays on the crag while the shadow follows the terrain below it', () => {
  const landmark = buildMoonsSpawn();
  const ground = (x: number, z: number) => 2 + 0.08 * x + 0.12 * z;
  landmark.placeAbove(ground);
  const stone = landmark.object.getObjectByName('fractured basalt')!;
  const castle = landmark.object.getObjectByName('silver citadel')!;
  const shadow = landmark.object.getObjectByName('soft ground shadow')!;
  assert.ok(shadow instanceof Mesh && shadow.material instanceof THREE.ShaderMaterial);
  landmark.object.updateMatrixWorld(true);
  const crag = new Box3().setFromObject(stone, true),
    towers = new Box3().setFromObject(castle, true);
  const width = crag.max.x - crag.min.x;
  assert.ok(width > 1.9 && width < 2.6 && crag.max.y - crag.min.y > 1);
  assert.ok(crag.min.y > ground(0, 0) + 0.9);
  assert.ok(towers.min.y < crag.max.y && towers.max.y > crag.max.y + 0.68);
  const positions = shadow.geometry.getAttribute('position');
  for (let i = 0; i < positions.count; i++) {
    assert.ok(Math.abs(positions.getY(i) - ground(positions.getX(i), positions.getZ(i)) - 0.045) < 1e-5);
  }
  assert.equal(shadow.material.depthWrite, false);
});

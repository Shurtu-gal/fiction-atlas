import assert from 'node:assert/strict';
import test from 'node:test';
import {
  northernRanges,
  surveyedCrests,
  surveyedLowland,
  surveyedRelief,
} from '../series/malazan/physical-relief.ts';

test('the Olyphara and Thalas spurs flank open country in Seven Cities', () => {
  const plain = northernRanges(473, 113);
  for (const [x, z] of [
    [478, 99],
    [474, 124],
    [428, 116],
  ]) {
    assert.ok(northernRanges(x, z) > plain + 2);
  }
  assert.ok(northernRanges(413, 147) < 1);
});

test('the foothills widen Fenn and Iceback while leaving registered valley bottoms open', () => {
  for (const [x, z] of [
    [519, 267],
    [590, 425],
  ]) {
    assert.ok(surveyedRelief(x, z, surveyedLowland(x, z)) > surveyedCrests(x, z));
  }
  for (const [x, z] of [
    [514, 285],
    [319, 380],
    [297, 387],
    [756, 393],
  ]) {
    assert.equal(surveyedRelief(x, z, surveyedLowland(x, z)), surveyedCrests(x, z));
  }
});

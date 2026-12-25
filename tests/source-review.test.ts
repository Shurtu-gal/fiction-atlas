import assert from 'node:assert/strict';
import test from 'node:test';
import { data } from '../series/malazan/facts.ts';
import { buildSnapshot } from '../engine/reading/snapshots.ts';

test('the opening snapshot matches the independent prologue reading', () => {
  const before = buildSnapshot(data, 'start');
  assert.equal(before.entries.length + before.panels.length, 0);
  const after = buildSnapshot(data, 'prologue');
  const byId = new Map(after.entries.map((entry) => [entry.id, entry]));
  assert.deepEqual(
    after.panels.map((panel) => panel.id),
    ['malaz-city'],
  );
  assert.equal(byId.get('surly')?.name, 'Surly');
  assert.ok(byId.get('surly')?.aliases.includes('Laseen'));
  assert.equal(byId.get('paran')?.lastSeen?.place, 'Mock’s Hold');
  assert.equal(byId.get('bridgeburners')?.figures, 2);
  assert.equal(byId.get('dujek-wing')?.plot, undefined);
  assert.equal(byId.get('dujek-wing')?.references[0].certainty, 'reported');
  assert.equal(byId.get('unta')?.plot, undefined);
  assert.equal(byId.get('sorry'), undefined);
  assert.ok(byId.get('mouse')?.references.some((reference) => reference.source.paragraph === 7));
  // The published north-up Malaz City plate has its bay on the east.
  assert.ok(byId.get('mouse')!.plot!.at[0] < byId.get('harbour')!.plot!.at[0]);
  assert.ok(byId.get('hold')!.plot!.at[1] < byId.get('mouse')!.plot!.at[1]);
  assert.ok(after.panels[0].terrain.some((shape) => shape.tone === 'cliff' && shape.height));
});

test('the Chapter 1 atlas preserves the independent reading’s limits on locations and routes', () => {
  const after = buildSnapshot(data, 'chapter-1');
  const byId = new Map(after.entries.map((entry) => [entry.id, entry]));
  assert.deepEqual(
    after.panels.map((panel) => panel.id),
    ['malaz-city', 'itko-kan', 'unta'],
  );
  assert.equal(byId.get('paran')?.lastSeen?.place, 'House Paran estate');
  assert.equal(byId.get('lorn')?.lastSeen?.place, 'Tower of Dust');
  assert.equal(byId.get('cavalry')?.lastSeen?.place, 'Coast-road dip');
  assert.equal(byId.get('cavalry')?.affiliation, 'Itko Kanese Eighth Cavalry');
  assert.equal(byId.get('cavalry')?.condition, 'fallen');
  assert.equal(byId.get('onearms-host')?.plot, undefined);
  assert.equal(byId.get('felisin')?.lastSeen, undefined);
  assert.equal(byId.get('sorry')?.lastSeen?.place, 'Kan recruiting office');
  assert.equal(byId.get('sorry')?.affiliation, undefined);
  assert.equal(byId.get('fishergirl')?.name, 'Unnamed fishergirl');
  assert.equal(byId.get('old-kan-road')?.route?.certainty, 'approximate');
  assert.deepEqual(byId.get('old-kan-road')?.route?.points?.at(-1), byId.get('gerrom')?.plot?.at);
  assert.deepEqual(byId.get('crest-walk')?.route?.points?.at(-1), byId.get('promontory')?.plot?.at);
  assert.notDeepEqual(byId.get('crest-walk')?.route?.points?.at(-1), byId.get('fishing-village')?.plot?.at);
  assert.equal(byId.get('warren')?.route?.points, undefined);
  assert.equal(byId.get('paddy-road')?.plot, undefined);
  assert.ok(byId.get('coastal-roadside')?.plot?.radius);
  assert.equal(byId.get('coastal-roadside')?.references[0].certainty, 'approximate');
  assert.ok(byId.get('paran')?.references.some((reference) => reference.when === '1154 Burn’s Sleep'));
});

test('later ranks, sightings and artwork follow the independent chapter audit', () => {
  const second = buildSnapshot(data, 'chapter-2');
  const third = buildSnapshot(data, 'chapter-3');
  const fourth = buildSnapshot(data, 'chapter-4');
  const fifth = buildSnapshot(data, 'chapter-5');
  assert.match(second.entries.find((entry) => entry.id === 'paran')!.affiliation!, /Lieutenant/);
  assert.match(third.entries.find((entry) => entry.id === 'paran')!.affiliation!, /Captain/);
  for (const id of ['fifth-army', 'sixth-army']) {
    const unit = third.entries.find((entry) => entry.id === id)!;
    assert.equal(unit.lastSeen?.place, 'Road approaching Pale');
    assert.equal(unit.lastSeen?.scope, 'remnants');
    assert.equal(unit.plot, undefined);
  }
  assert.doesNotMatch(JSON.stringify(third), /Hounds of Shadow/);
  assert.match(JSON.stringify(fourth), /Hounds of Shadow/);
  assert.equal(fourth.panels.find((panel) => panel.id === 'darujhistan')?.relief, undefined);
  const sighting = fifth.entries.find((entry) => entry.id === 'talo-krafar');
  assert.equal(sighting?.lastSeen?.place, 'K’rul Temple belfry');
  assert.equal(sighting?.references[0].source.paragraph, 92);
  assert.equal(sighting?.references[0].after, 'chapter-5');
  assert.ok(fifth.entries.find((entry) => entry.id === 'darujhistan-wharf')?.plot?.radius);
});

test('the Chapter 2 and 3 records distinguish later sightings from the first view of each hill', () => {
  const second = buildSnapshot(data, 'chapter-2').entries;
  for (const [id, paragraph] of Object.entries({ calot: 231, nightchill: 233, akaronys: 234 })) {
    const entry = second.find((e) => e.id === id)!;
    assert.equal(entry.condition, 'fallen');
    assert.equal(entry.references[0].source.paragraph, paragraph);
    assert.equal(entry.references[0].sighting, 'last');
  }
  const third = buildSnapshot(data, 'chapter-3').entries;
  for (const id of ['sorry', 'whiskeyjack', 'quick-ben', 'kalam']) {
    const rider = third.find((e) => e.id === id)!;
    assert.equal(rider.lastSeen?.place, 'Third hill slope');
    assert.ok(rider.plot?.radius);
    assert.equal(rider.references[0].source.paragraph, 134);
    assert.equal(rider.references[0].after, 'chapter-3');
    assert.ok(second.find((e) => e.id === id)!.lastSeen?.place !== rider.lastSeen?.place);
  }
  for (const id of ['second-army', 'ninth-squad', 'bridgeburners'])
    assert.equal(third.find((e) => e.id === id)!.lastSeen?.scope, 'members');
});

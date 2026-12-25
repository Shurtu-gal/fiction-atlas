import assert from 'node:assert/strict';
import test from 'node:test';
import { geography } from '../series/malazan/geography.ts';

test('the public chart represents the northern and southern plate relationships before any story', () => {
  const places = new Map(geography.map((place) => [place.id, place]));
  assert.equal(places.size, geography.length);
  const pin = (name: string) => {
    const entry = places.get(name);
    assert.ok(entry?.source && entry.note && entry.at.length === 2, 'Missing plate record for ' + name);
    return entry.at;
  };
  for (const [west, east] of [
    ['hissar', 'dosin-pali'],
    ['falair', 'belade'],
    ['belid', 'strike'],
    ['lake-seti', 'ero-lake'],
    ['clatar-sea', 'aren'],
    ['lallit', 'paliss'],
    ['canyon-lands', 'gangrek'],
    ['gangrek', 'himatan'],
    ['lake-fort', 'lake-blessing'],
    ['bluerose-sea', 'drene'],
    ['gedry', 'letheras'],
  ]) {
    assert.ok(pin(west)[0] < pin(east)[0], west + ' lies west of ' + east);
  }
  for (const [north, south] of [
    ['karakarang', 'dosin-pali'],
    ['cabil', 'belade'],
    ['ugarat', 'clatar-sea'],
    ['karashimesh', 'karas-sea'],
    ['lorest', 'fist-sea'],
    ['paliss', 'banith'],
    ['lake-fort', 'lake-blessing'],
    ['kurzan', 'weeping-plains'],
    ['letheras', 'dracons-sea'],
  ]) {
    assert.ok(pin(north)[1] < pin(south)[1], north + ' lies north of ' + south);
  }
  assert.ok(pin('bastion')[0] < pin('coral')[0] && pin('bastion')[1] > pin('coral')[1]);
  assert.ok(pin('gress')[0] > pin('dracons-sea')[0] && pin('gress')[1] < 391.6);
  assert.ok(pin('genabaris')[0] < pin('malyntaeas')[0] && pin('malyntaeas')[1] > pin('malyn-sea')[1]);
  assert.ok(pin('arath-forest')[0] > pin('ehrlitan')[0]);
  assert.ok(pin('dhavran')[0] < pin('gredfallan')[0] && pin('dhavran')[1] < pin('gredfallan')[1]);
  assert.ok(!places.has('jakal-viharn') || places.get('jakal-viharn')?.kind !== 'city');
});

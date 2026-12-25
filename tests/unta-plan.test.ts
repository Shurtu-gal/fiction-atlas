import { strict as assert } from 'node:assert';
import test from 'node:test';
import { Mesh } from 'three';
import { panels } from '../series/malazan/maps.ts';
import { buildCityArt } from '../series/malazan/scene/city-art.ts';

const chapter = panels.find((p) => p.id === 'unta')!.terrain;
const landmarks = chapter.filter((item) => item.permanent);
const town = (bank: number, edition?: string) =>
  buildCityArt('unta', (x) => Math.min(1, (bank - x) * 0.38), landmarks, true, edition);
const vertices = (city: ReturnType<typeof town>, name: string) => {
  const mesh = city.getObjectByName(name);
  assert.ok(mesh instanceof Mesh, name);
  return mesh.geometry.getAttribute('position').array;
};

test('the illustrated capital reaches its eastern bank and omits wharves without water', () => {
  for (const bank of [110, 126]) {
    const xs = vertices(town(bank), 'Harbour quays').filter((_: number, i: number) => i % 3 === 0);
    assert.ok(Math.min(...xs) < bank - 1 && Math.max(...xs) > bank + 6);
  }
  assert.equal(town(190).getObjectByName('Harbour quays'), undefined);
});

test('later capital details keep the same houses and quays', () => {
  const base = town(119),
    gardens = town(119, 'estates'),
    towers = town(119, 'skyline');
  for (const group of ['Harbour quays', 'Walls and rooflines']) {
    const street = buildCityArt('unta', (x) => Math.min(1, (119 - x) * 0.38), chapter, true, 'estates');
    assert.deepEqual(vertices(street, group), vertices(gardens, group));
    assert.deepEqual(vertices(base, group), vertices(gardens, group));
    assert.deepEqual(vertices(base, group), vertices(towers, group));
  }
  const skyline = 'Estate fountains and skyline';
  assert.equal(base.getObjectByName(skyline), undefined);
  assert.ok(vertices(towers, skyline).length > vertices(gardens, skyline).length);
});

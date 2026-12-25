import { fileFor } from '../series/malazan/checkpoints.ts';
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { library } from '../series/malazan/library.ts';
import type { Snapshot } from '../engine/series/atlas-types.ts';
import { daruEastWall, daruScale, daruWharf } from '../series/malazan/scene/daru-art.ts';
import { cityNames } from '../series/malazan/labels-city.ts';
import { geography } from '../series/malazan/geography.ts';
import { lakeOutline } from '../series/malazan/scene/world-art.ts';

const at = (n: number, id: string): Snapshot =>
  JSON.parse(readFileSync('public/' + fileFor(library[n - 1], id), 'utf8'));
test('each volume has a source-gated course and a reader can still distinguish unplotted journeys', () => {
  for (const [i, volume] of library.entries()) {
    const cards = at(i + 1, volume.sections.at(-1)!.id).entries.filter((e) => e.kind === 'route');
    const plotted = cards.filter((e) => e.route?.points || e.route?.regional);
    assert.ok(plotted.length && plotted.length < cards.length, volume.title);
    for (const card of plotted) {
      assert.equal(card.route!.certainty, 'approximate', card.name);
      assert.ok(card.references.some((r) => r.certainty === 'approximate'));
      assert.ok(!card.route!.points || card.route!.panel);
    }
  }
});
function water([x, z]: readonly number[]) {
  let inside = false;
  for (const [i, [a, b]] of lakeOutline.entries()) {
    const [c, d] = lakeOutline[(i + 1) % lakeOutline.length];
    if (b > z !== d > z && x < a + ((c - a) * (z - b)) / (d - b)) inside = !inside;
  }
  return inside;
}
test('land and lake journeys follow the printed basin without disclosing a destination as an arrival', () => {
  const land = 'Pale to Jatem’s Worry';
  assert.ok(!at(1, 'chapter-6').entries.some((e) => e.name === land));
  const via = at(1, 'chapter-7').entries.find((e) => e.name === land)!.route!;
  assert.ok(via.regional && via.certainty === 'approximate');
  assert.ok(via.regional.stops.length === 4);
  const [x, z] = geography.find((g) => g.id === 'darujhistan')!.at;
  const [u, v] = cityNames.find((n) => n.id === 'jatems-worry-road')!.path.at(-1)!;
  const [a, b] = via.regional.path.at(-1)!;
  assert.ok(a > x + (daruEastWall - daruWharf[0]) * daruScale, 'the route stops outside the eastern wall');
  assert.ok(
    Math.hypot(a - x - (u - daruWharf[0]) * daruScale, b - z - (v - daruWharf[1]) * daruScale) < 0.02,
    'the endpoint coincides with the mapped approach',
  );
  const boat = at(1, 'epilogue').entries.find((e) => e.name === 'Along Lake Azur toward Dhavran')!.route!;
  assert.ok(boat.regional && boat.regional.stops.at(-1)!.name.startsWith('Toward'));
  for (const route of [boat.regional, via.regional]) {
    for (const [i, [a, b]] of route.path.slice(1).entries()) {
      const [x, z] = route.path[i];
      for (let n = 0; n <= 30; n++)
        assert.equal(water([x + ((a - x) * n) / 30, z + ((b - z) * n) / 30]), route === boat.regional);
    }
  }
  assert.ok(!at(1, 'epilogue').panels.some((p) => p.id === 'dhavran'));
  assert.ok(!at(1, 'chapter-24').entries.some((e) => e.name === 'Along Lake Azur toward Dhavran'));
});
test('new street, bank and hill paths respect the coast, river bank and stated endpoint', () => {
  const trace = (volume: number, chapter: number, name: string) => {
    assert.ok(!at(volume, 'chapter-' + (chapter - 1)).entries.some((e) => e.name === name && e.route));
    const found = at(volume, 'chapter-' + chapter).entries.find((e) => e.name === name && e.route);
    assert.equal(found?.route?.certainty, 'approximate');
    return found!.route!;
  };
  const descent = trace(1, 7, 'Despot’s Barbican to the pier');
  assert.equal(descent.panel, 'darujhistan');
  assert.deepEqual(descent.points?.[0], [101, 48]);
  assert.ok(descent.points!.at(-1)![1] < 30);
  const road = trace(3, 20, 'Capustan west past the refugee camp').regional!;
  for (const [i, [x, z]] of road.path.entries()) {
    if (i) assert.ok(x < road.path[i - 1][0]);
    assert.ok(z < 233 + (x - 736) * 0.5);
  }
  const spur = trace(3, 24, 'From the line to the hilltop');
  assert.equal(spur.panel, 'coral-approach');
  assert.deepEqual(spur.points!.at(-1), [49, 40]);
});
test('early and later regional descriptions remain volume-specific and a report never gets a trace', () => {
  for (const [v, id] of [
    [1, 'chapter-7'],
    [3, 'chapter-2'],
    [4, 'chapter-3'],
    [6, 'prologue'],
    [9, 'chapter-16'],
  ] as const) {
    const lines = at(v, id).entries.filter((e) => e.route?.regional);
    assert.ok(lines.length, library[v - 1].title);
    for (const entry of lines) {
      const r = entry.route!.regional!;
      assert.equal(entry.route!.certainty, 'approximate');
      assert.ok(r.stops.every((s) => r.path[s.index] && s.name && Number.isInteger(s.index)));
      assert.ok(entry.references.some((ref) => ref.source.volume === library[v - 1].id));
    }
    assert.ok(!at(v, 'start').entries.some((e) => e.route?.regional));
  }
});

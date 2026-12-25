import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import type { Review } from '../importer/model.ts';
import { compileReview } from '../importer/compile.ts';
import { read } from '../importer/files.ts';
import { clearPlaces, type Reading } from '../engine/reading/reading.ts';
import { validSitePlan, type SitePlan } from '../engine/series/site-plan.ts';
import { validApproach } from '../engine/series/approach.ts';
import { buildSite } from '../engine/terrain/built-site.ts';
import { siteRelief } from '../engine/terrain/site-relief.ts';

const worlds = ['inheritance', 'middle-earth', 'asoiaf'];
const load = (id: string) => read<Review>('series/' + id + '/review.json');

test('an approach requires a passage and bounded, valid local geometry', () => {
  const site = load('inheritance').approaches!.find((a) => a.site)!.site!;
  const view = { place: 'test', form: 'site', source: 'opening', note: 'local', site } as const;
  assert(!validApproach(view));
  assert(!validApproach({ ...view, form: 'wood' }));
  assert(validApproach({ ...view, volume: 'one', section: 'one' }));
  for (const patch of [
    { colors: {} },
    { paths: [null] },
    { pieces: null },
    {
      groups: [
        [
          'pine',
          [
            [0, 0],
            [3, 1],
            [1, 2],
          ],
          100000,
          2,
        ],
      ],
    },
    {
      water: [
        [
          [1, 1],
          [1, 2],
          [NaN, 4],
        ],
      ],
    },
    {
      islands: [
        [
          [
            [0, 0],
            [3, 1],
            [1, 2],
          ],
        ],
      ],
    },
    {
      paths: [
        [
          'bridge',
          [
            [1, 2],
            [1, 2],
          ],
          1,
          1,
        ],
      ],
    },
    { pieces: [['tower', 121, 25, 5, 5, 8]] },
    { pieces: [['inn', 5, 5, -3, 3, 8]] },
    { pieces: [['inn', 5, 5, 3, 3, 8, 0, 'junk']] },
  ]) {
    assert.equal(validSitePlan({ ...site, ...patch } as SitePlan), false);
  }
});

test('site discoveries, condition changes and edition citations follow all 696 snapshots', () => {
  let steps = 0,
    total = 0;
  for (const id of worlds) {
    const review = load(id);
    const sites = review.approaches!.filter((a) => a.site);
    total += sites.length;
    const files = compileReview(review);
    const physical = JSON.stringify(files.get('worlds/' + id + '.json'));
    assert.doesNotMatch(physical, /"site":|"pieces":|"approaches":/);
    const known = new Map<string, (typeof sites)[number]>();
    for (const b of review.volumes)
      for (const section of ['start', ...b.sections.map((s) => s.id)]) {
        const step = b.id + '/' + section;
        for (const a of sites)
          if ('volume' in a && a.volume === b.id && a.section === section) known.set(a.place, a);
        const { reading } = files.get('checkpoints/' + id + '/' + step + '.json') as { reading: Reading };
        const active = reading.approaches?.filter((a) => a.site) ?? [];
        assert.equal(active.length, known.size, step);
        for (const view of active) {
          const source = known.get(view.place)!;
          assert(source && 'volume' in source, step);
          assert.equal(view.volume, source.volume);
          assert.equal(view.section, source.section);
          assert.equal(view.note, source.note);
          assert.deepEqual(view.site, source.site);
          assert.match(view.source, /Scenes? \d+(?:–\d+)? · ¶ \d+/);
          assert(clearPlaces(reading).has(view.place), step);
        }
        steps++;
      }
  }
  assert.equal(steps, 696);
  assert(total >= 16);
});

test('authored islets interrupt a channel without filling the passage between them', () => {
  const site = load('asoiaf').approaches!.find((a) => a.place === 'braavos')!.site!;
  const terrain = siteRelief(site, () => 2, 2, '#254c52');
  const [, x, z, width] = site.pieces.find(([k]) => k === 'statue')!;
  for (const side of [-1, 1]) assert(terrain.level(x + side * width * 0.36, z) > 5);
  assert(terrain.level(x, z) < 0);
  assert(terrain.bank(x, z) < 0);
});

test('the same local sheets generate stable, finite silhouettes within the draw budget', () => {
  for (const id of worlds)
    for (const a of load(id).approaches ?? []) {
      if (!a.site) continue;
      const site = a.site;
      const terrain = siteRelief(site, () => 12, 3, '#356468');
      const inspect = () => {
        const scene = buildSite(site, terrain.bank, terrain.level);
        assert(scene.children.length <= 9);
        let parts = 0;
        const meshes: THREE.Mesh[] = [];
        scene.traverse((item) => {
          if (item instanceof THREE.Mesh) meshes.push(item);
        });
        assert(meshes.length <= 16);
        const result = meshes.map((item) => {
          const mesh = item.geometry;
          mesh.computeBoundingSphere();
          assert(mesh.boundingSphere && Number.isFinite(mesh.boundingSphere.radius));
          if (!(item instanceof THREE.InstancedMesh)) return item.name;
          assert(item.instanceMatrix.array.every(Number.isFinite));
          assert(item.instanceColor?.array.every(Number.isFinite));
          parts += item.count;
          return [item.name, item.count, item.boundingSphere!.radius];
        });
        assert(parts > 10 && parts < 10000, [id, a.place, parts].join('/'));
        return result;
      };
      assert.deepEqual(inspect(), inspect(), a.place);
    }
});

test('the roadside settlement waits for its own passage while the castle is already visible', () => {
  const data = compileReview(load('asoiaf'));
  const view = (n: number) => {
    const row = data.get('checkpoints/asoiaf/a-game-of-thrones/chapter-' + n + '.json') as {
      reading: Reading;
    };
    return row.reading.approaches?.find((a) => a.place === 'winterfell')?.site;
  };
  assert.equal(view(7), undefined);
  for (const n of [8, 23, 24]) {
    const sheet = view(n)!;
    assert(sheet.paths.some(([kind]) => kind === 'gallery'));
    assert.equal(
      sheet.pieces.some(([kind]) => kind === 'inn'),
      n >= 24,
    );
    assert.equal(
      sheet.groups?.some(([kind]) => kind === 'house'),
      n >= 24,
    );
  }
});

test('the valley, its buildings and a later volume’s changed terrain use the arrival evidence', () => {
  const data = compileReview(load('middle-earth'));
  const before = data.get('checkpoints/middle-earth/fellowship/book-1-chapter-12.json') as {
    reading: Reading;
  };
  const after = data.get('checkpoints/middle-earth/fellowship/book-2-chapter-1.json') as { reading: Reading };
  for (const snap of [before, after]) {
    const valley = snap.reading.approaches!.find((a) => a.place === 'rivendell')!.site!;
    assert.equal(
      valley.pieces.some(([kind]) => kind === 'hall'),
      snap === after,
    );
    assert.equal(
      valley.paths.some(([kind]) => kind === 'fall'),
      snap === after,
    );
  }
  const arrival = data.get('checkpoints/middle-earth/two-towers/book-3-chapter-8.json') as {
    reading: Reading;
  };
  const ring = arrival.reading.approaches!.find((a) => a.place === 'isengard')!;
  assert(ring.site!.water?.length);
  assert(ring.site!.pieces.some(([kind]) => kind === 'ruin'));
  assert.match(ring.source, /Scene 10 · ¶ 113–117/);
});

test('terraces accumulate on land and a projecting shelf has a separate occupied deck', () => {
  const plan = load('inheritance').approaches!.find((a) => a.place === 'uru-baen')!.site!;
  const [, under, thickness, deck] = plan.shelves![0];
  assert(deck?.pieces.length);
  assert(validSitePlan(plan));
  const bad = structuredClone(plan);
  bad.shelves![0][3]!.paths[0][0] = 'bridge';
  assert(!validSitePlan(bad));
  const terrain = siteRelief(plan, () => 50, 6.25, '#224466');
  const scene = buildSite(plan, terrain.bank, terrain.level);
  const slab = new THREE.Box3().setFromObject(scene.getObjectByName('Rock ledge')!);
  assert.equal(slab.min.y, under);
  assert.equal(slab.max.y, under + thickness);
  const top = scene.children.find((o) => o.name === 'Chapter approach');
  assert(top && new THREE.Box3().setFromObject(top).max.y > slab.max.y);
  const citadel = plan.pieces.filter(([kind]) => kind === 'keep');
  assert(citadel.length);
  for (const [, x, z, , , h] of citadel) assert(terrain.level(x, z) + h < under);

  const city = load('middle-earth').approaches!.find((a) => a.place === 'minas-tirith')!.site!;
  assert.equal(city.terraces?.length, 6);
  const profile = siteRelief({ ...city, hills: [], pieces: [] }, () => 10, 3, '#123456');
  const flooded = siteRelief(city, () => -1, 3, '#123456');
  assert(profile.level(47, 45) > profile.level(82, 45) + 18);
  assert(flooded.level(47, 45) < 0);
});

test('a watch tree, its buildings and the later sight of distant lights remain distinct', () => {
  const plans = load('inheritance').approaches!;
  const watch = plans.find((a) => a.place === 'ceris')!.site!;
  const glimpse = plans.find((a) => a.place === 'silthrim')!.site!;
  assert.equal(watch.pieces.filter(([kind]) => kind === 'house').length, 3);
  assert.equal(watch.pieces.filter(([kind]) => kind === 'watch-oak').length, 1);
  assert(glimpse.pieces.every(([kind]) => ['tree', 'pine', 'glimmer'].includes(kind)));
  const view = buildSite(
    glimpse,
    () => 8,
    () => 2,
  );
  const lights = view.getObjectByName('light');
  assert(lights instanceof THREE.InstancedMesh && lights.material instanceof THREE.MeshBasicMaterial);
  assert(!lights.castShadow);
  const elevations = new Set<number>();
  for (let i = 0; i < lights.count; i++) elevations.add(lights.instanceMatrix.array[i * 16 + 13]);
  assert(elevations.size > 3);
});

test('the single arch leaves a navigable channel and the road passes through the water tower', () => {
  const site = load('asoiaf').approaches!.find((a) => a.place === 'the-twins')!.site!;
  const path = site.paths.find(([kind]) => kind === 'tower-bridge')!;
  assert(path);
  const arch: SitePlan = {
    colors: site.colors,
    pieces: [],
    paths: [
      [
        'tower-bridge',
        [
          [40, 45],
          [80, 45],
        ],
        4,
        5,
      ],
    ],
  };
  const scene = buildSite(
    arch,
    () => 1,
    () => 1,
  );
  assert(!scene.getObjectByName('round'), 'no piers below the bridge');
  const blocks = scene.getObjectByName('block');
  assert(blocks instanceof THREE.InstancedMesh);
  scene.updateMatrixWorld();
  const ray = new THREE.Raycaster();
  const hits = (p: THREE.Vector3, v: THREE.Vector3, range: number) => {
    ray.set(p, v);
    ray.far = range;
    return ray.intersectObject(blocks, false).length;
  };
  assert.equal(hits(new THREE.Vector3(60, 2, 35), new THREE.Vector3(0, 0, 1), 20), 0);
  assert.equal(hits(new THREE.Vector3(52, 7.3, 45), new THREE.Vector3(1, 0, 0), 16), 0);
  assert(hits(new THREE.Vector3(60, 7.3, 45), new THREE.Vector3(0, 1, 0), 7) > 0);
  assert(
    !validSitePlan({
      ...arch,
      paths: [
        [
          'arch',
          [
            [0, 0],
            [10, 10],
            [20, 20],
          ],
          3,
          4,
        ],
      ],
    }),
  );
});

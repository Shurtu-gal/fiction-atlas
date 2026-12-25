import assert from 'node:assert/strict';
import type { Geography } from '../engine/series/atlas-types.ts';
import type { Reading } from '../engine/reading/reading.ts';
import type { Passage, Review } from './model.ts';

// The surveyed chart is useful inside the importer. Only the permanent
// subset ships with world terrain. Later pins travel in checkpoint files.
export function splitLocations(review: Review, all: readonly Geography[]) {
  function position(volume: string, section: string) {
    const index = review.volumes.findIndex((b) => b.id === volume);
    const book = review.volumes[index];
    const n = section === 'start' ? 0 : book?.sections.findIndex((s) => s.id === section) + 1;
    assert(book && (n > 0 || section === 'start'), 'Invalid place release · ' + volume + '/' + section);
    return { index, n, volume, section };
  }
  function passage(p: Passage) {
    const when = position(p.volume, p.section);
    assert(
      when.n &&
        Number.isSafeInteger(p.scene) &&
        p.scene > 0 &&
        Number.isSafeInteger(p.paragraph) &&
        p.paragraph > 0 &&
        (p.end === undefined || (Number.isSafeInteger(p.end) && p.end >= p.paragraph)),
      'Invalid place citation',
    );
    const book = review.volumes[when.index];
    const source =
      book.title +
      ' · ' +
      book.sections[when.n - 1].name +
      ' · Scene ' +
      p.scene +
      ' · ¶ ' +
      p.paragraph +
      (p.end ? '–' + p.end : '');
    return { when, source };
  }
  const delayed = new Map<string, (r: Reading, index: number, n: number) => void>();
  const byId = new Map(all.map((p) => [p.id, p]));
  for (const place of review.places) {
    if (place.mentioned || place.located)
      assert(review.gatePlatePlaces && !place.learned, 'Conflicting place release · ' + place.id);
    if (!review.gatePlatePlaces || place.learned) continue;
    const plate = review.plates.find((p) => p.id === place.plate)!;
    const printed = position(plate.volume ?? review.volumes[0].id, plate.after ?? 'start');
    if (!printed.index && !printed.n) continue;
    const heard = place.mentioned && passage(place.mentioned);
    const located = place.located && passage(place.located);
    const geography = byId.get(place.id)!;
    const prominent = !review.overview || review.overview.includes(place.id);
    delayed.set(place.id, (reading, index, n) => {
      const known = (p: typeof printed) => p.index < index || (p.index === index && p.n <= n);
      const gate = known(printed) ? printed : located && known(located.when) ? located.when : undefined;
      if (gate) {
        const source = gate === printed ? geography.source : located!.source;
        (reading.locations ??= []).push({
          ...geography,
          source,
          volume: gate.volume,
          section: gate.section,
          prominent,
          ...(gate === printed ? {} : { witnessed: true as const }),
        });
      } else if (heard && known(heard.when)) {
        const { volume, section, paragraph, scene, end } = place.mentioned!;
        (reading.heard ??= []).push({
          name: place.name,
          volume,
          section,
          paragraph,
          scene,
          ...(end ? { end } : {}),
        });
      }
    });
  }
  return {
    permanent: all.filter((p) => !delayed.has(p.id)),
    visible: (id: string) => !delayed.has(id),
    add(reading: Reading, index: number, n: number) {
      for (const release of delayed.values()) release(reading, index, n);
    },
  };
}

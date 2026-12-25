import assert from 'node:assert/strict';
import type { Inventory, Review } from './model.ts';

const positive = (x: number) => Number.isSafeInteger(x) && x > 0;
const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export function unique(rows: { id: string }[], kind: string) {
  assert.equal(new Set(rows.map((r) => r.id)).size, rows.length, 'Duplicate ' + kind);
  for (const row of rows) assert.ok(slug.test(row.id), 'Invalid ' + kind + ' ' + row.id);
}

export function verifyEdition(review: Review, volumeIndex: number, book: Inventory) {
  const volume = review.volumes[volumeIndex];
  assert.ok(book.spine.length && book.digest && book.title, 'Unreadable edition');
  const location = (file: string, paragraph: number) => {
    const page = book.spine.findIndex((item) => item.file === file);
    assert.ok(page >= 0, 'Outside the reading order · ' + file);
    assert.ok(
      positive(paragraph) && paragraph <= Math.max(book.spine[page].paragraphs, 1),
      'Invalid section start · ' + file,
    );
    return page + paragraph / (book.spine[page].paragraphs + 2);
  };
  const boundaries = volume.sections.map((s) => location(s.file, s.first ?? 1));
  boundaries.forEach((value, i) =>
    assert.ok(!i || boundaries[i - 1] < value, 'Section order changed · ' + volume.sections[i].id),
  );
  for (const plate of review.plates.filter((p) => (p.volume ?? review.volumes[0].id) === volume.id)) {
    assert.ok(book.images.includes(plate.file), 'Missing plate · ' + plate.file);
  }
  const sources = [
    ...review.events,
    ...(review.approaches ?? []).flatMap((a) => ('volume' in a ? [{ ...a, id: a.place }] : [])),
    ...(review.roads ?? []).flatMap((r) => (r.passage ? [{ ...r.passage, id: r.id }] : [])),
    ...review.places.flatMap((p) =>
      [p.learned, p.mentioned, p.located].flatMap((ref) => (ref ? [{ ...ref, id: p.id }] : [])),
    ),
  ];
  for (const event of sources.filter((e) => e.volume === volume.id)) {
    const i = volume.sections.findIndex((s) => s.id === event.section);
    assert.ok(i >= 0, 'Unknown source section · ' + event.id);
    const section = volume.sections[i];
    const file = event.file ?? section.file;
    const end = event.end ?? event.paragraph;
    const limit = book.spine.find((s) => s.file === file)?.paragraphs ?? 0;
    assert.ok(
      positive(event.scene) &&
        positive(event.paragraph) &&
        positive(end) &&
        end >= event.paragraph &&
        end <= limit,
      'Missing passage · ' + event.id + ' in ' + file,
    );
    assert.ok(
      location(file, event.paragraph) >= boundaries[i] &&
        (boundaries[i + 1] !== undefined ? location(file, end) < boundaries[i + 1] : file === section.file),
      'Passage outside its section · ' + event.id,
    );
  }
  return { volume: volume.id, title: book.title, digest: book.digest };
}

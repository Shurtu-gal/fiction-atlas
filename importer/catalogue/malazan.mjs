// Private catalogue bridge. Read the existing typed inventories without loading the renderer.
import { geography } from '../../series/malazan/geography.ts';
import { platesByBook } from '../../series/malazan/plate-index.ts';
import { eastNames } from '../../series/malazan/labels-east.ts';
import { northNames } from '../../series/malazan/labels-north.ts';
import { westNames } from '../../series/malazan/labels-west.ts';
import { cityNames } from '../../series/malazan/labels-city.ts';
import { letherasNames } from '../../series/malazan/labels-letheras.ts';
import { capustanNames } from '../../series/malazan/capustan-plan.ts';

const references = new Map(geography.map((p) => [p.id, []]));
platesByBook.forEach((book, b) =>
  book.forEach((plate, i) => {
    for (const id of plate.places) references.get(id)?.push([b + 1, i + 1].join('.'));
  }),
);
const guides = [...eastNames, ...northNames, ...westNames, ...cityNames, ...letherasNames, ...capustanNames];
const places = geography.map((p) => ({ ...p, sheets: references.get(p.id) }));
process.stdout.write(JSON.stringify({ places, guides }));

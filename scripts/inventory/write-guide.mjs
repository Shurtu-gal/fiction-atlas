import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

// The guide opens from disk. Inline the records to avoid a file:// fetch,
// and escape script delimiters in free-form catalogue text.
export function writeGuide(name, inventory) {
  const root = new URL('../../.review/', import.meta.url);
  mkdirSync(root, { recursive: true });
  const folder = new URL(name + '/', root);
  mkdirSync(folder);
  const template = readFileSync(new URL('guide.html', import.meta.url), 'utf8');
  const records = JSON.stringify(inventory).replaceAll('<', '\\u003c');
  writeFileSync(
    new URL('index.html', folder),
    template.replace('<!-- inventory -->', () => records),
    { flag: 'wx' },
  );
  console.log('Open .review/' + name + '/index.html');
}

// Optional offline comparison. Only write temporary derivatives under .review.
import { execFileSync } from 'node:child_process';
import { readFileSync, statSync, mkdirSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
const output = '.review/goal2/encoding';
const catalog = JSON.parse(readFileSync('assets/catalog.json', 'utf8'));
mkdirSync(output, { recursive: true });
const rows = [];
for (const entry of catalog.assets)
  for (const file of entry.files ?? []) {
    const encoded = join(output, basename(file.path, '.jpg') + '.webp');
    // Decoded normal directions should not change. Test reversible encoding.
    execFileSync('cwebp', ['-quiet', '-lossless', file.path, '-o', encoded]);
    const jpeg = statSync(file.path).size,
      webp = statSync(encoded).size;
    rows.push({ id: entry.id, space: file.space, jpeg, webp });
  }
const report = {
  rows,
  jpeg: rows.reduce((n, r) => n + r.jpeg, 0),
  webp: rows.reduce((n, r) => n + r.webp, 0),
};
writeFileSync(join(output, 'results.json'), JSON.stringify(report, null, 2) + '\n');
console.log('JPEG', report.jpeg, 'bytes, lossless WebP', report.webp, 'bytes');

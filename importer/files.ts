import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compileEdition } from './sheet-fit.ts';
import type { Review, Approval } from './model.ts';

export const root = fileURLToPath(new URL('../', import.meta.url));
export const digest = (data: unknown) => createHash('sha256').update(JSON.stringify(data)).digest('hex');
export function read<T>(path: string): T {
  return JSON.parse(readFileSync(root + path, 'utf8'));
}
export function write(path: string, data: unknown, pretty = false) {
  const file = root + path;
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file + '.tmp', JSON.stringify(data, null, pretty ? 2 : 0) + '\n');
  renameSync(file + '.tmp', file);
}
export const catalog = () => read<{ id: string; title: string }[]>('series/library.json');
export function published() {
  const files = new Map<string, unknown>();
  for (const { id, title } of catalog()) {
    assert.match(id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    const review = read<Review>('series/' + id + '/review.json');
    const approval = read<Approval>('series/' + id + '/approval.json');
    assert.ok(
      approval.version === 1 &&
        approval.review === digest(review) &&
        review.id === id &&
        review.title === title,
      'Unreviewed change · stage and verify ' + id,
    );
    for (const [path, data] of compileEdition(review)) {
      assert.ok(!files.has(path), 'Duplicate output ' + path);
      files.set(path, data);
    }
  }
  return files;
}

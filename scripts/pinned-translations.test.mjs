import { test } from 'node:test';
import assert from 'node:assert/strict';
import { orphanTranslation } from './pinned-translations.mjs';

const has = (...paths) => (p) => paths.includes(p);

test('a pinned translation of a pinned English page is kept', () => {
  assert.equal(orphanTranslation('es/flow/install.md', has('flow/install.md')), false);
});

test('a pinned translation whose English page is generated is an orphan, so it never overwrites the content translation', () => {
  assert.equal(orphanTranslation('es/cascade/running.md', has('flow/install.md')), true);
  assert.equal(orphanTranslation('zh-hans/cascade/status.md', has()), true);
});

test('an English pinned page is never an orphan, and neither is a page whose first folder is not a language', () => {
  assert.equal(orphanTranslation('flow/install.md', has()), false);
  assert.equal(orphanTranslation('cascade/running.md', has()), false);
});

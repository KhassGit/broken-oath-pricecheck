import assert from 'node:assert/strict';
import { test } from 'node:test';
import { shouldUseInstalledCatalog } from '../guides/bundledCatalog.mjs';

test('installed Patch 101 cannot replace the bundled Patch 102 catalog', () => {
  assert.equal(shouldUseInstalledCatalog(null), false);
  assert.equal(shouldUseInstalledCatalog(101), false);
  assert.equal(shouldUseInstalledCatalog(102), true);
  assert.equal(shouldUseInstalledCatalog(103), true);
});

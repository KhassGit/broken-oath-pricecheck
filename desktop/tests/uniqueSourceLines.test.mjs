import test from 'node:test';
import assert from 'node:assert/strict';
import drops from '../uniqueDrops.json' with { type: 'json' };
import { uniqueSourceLines } from '../guides/uniqueSourceLines.mjs';

test('The Kindled Ward lists Core base weight separately from the Deepforge bonus', () => {
  const lines = uniqueSourceLines(drops.the_kindled_ward);
  assert.deepEqual(
    lines.map((line) => line.split('|')[0]),
    ['The Core · catalog base weight 20', 'Deepforge Halls · favoured weight 20 × 4 = 80'],
  );
});

test('named jackpot and fixed sources never inherit the catalog weight', () => {
  const drop = { weight: 20, pool: 'Signature', sources: ['The Core · jackpot', 'Riven Lord'] };
  assert.deepEqual(uniqueSourceLines(drop), drop.sources);
});

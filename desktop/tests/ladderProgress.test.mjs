import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compareRuptureProgress, formatRuptureProgress } from '../ladderProgress.mjs';

test('Rupture displays official Riven Tier after RL, without substituting ERT or pins', () => {
  assert.equal(formatRuptureProgress({ rupture_level: 200, riven_tier: 75, ert: 20 }), '200 · T75');
  assert.equal(formatRuptureProgress({ rupture_level: 200, riven_tier: 0 }), '200');
  assert.equal(formatRuptureProgress({ rupture_level: 180, ert: 20, pin_tier: 7 }), '180');
  assert.equal(formatRuptureProgress({ rupture_level: 0 }), '0');
  assert.equal(formatRuptureProgress({ riven_tier: 75 }), '—');
});

test('Rupture sort uses numeric RL, then numeric tier, then ladder rank', () => {
  const rows = [
    { rank: 6, rupture_level: 200, riven_tier: 75 },
    { rank: 1, rupture_level: 200, riven_tier: 10 },
    { rank: 3, rupture_level: 199 },
    { rank: 5, rupture_level: 200, riven_tier: 0 },
    { rank: 4, rupture_level: 200, riven_tier: 75 },
    { rank: 2 },
  ];
  const ranks = (ascending) =>
    [...rows].sort((a, b) => compareRuptureProgress(a, b, ascending)).map(({ rank }) => rank);
  assert.deepEqual(ranks(false), [4, 6, 1, 5, 3, 2]);
  assert.deepEqual(ranks(true), [3, 5, 1, 4, 6, 2]);
});

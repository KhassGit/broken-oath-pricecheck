import assert from 'node:assert/strict';
import { test } from 'node:test';
import { summarizeLadder } from '../ladderSummary.mjs';

test('league summary counts completions and finds independent maxima for known metrics', () => {
  const deepest = { rank: 6, rupture_level: 200, riven_tier: 75, sim_dps: 12, ehp: 9 };
  assert.deepEqual(
    summarizeLadder([
      { rank: 1, rupture_level: 200, guardian_dps_median: 5, sim_dps: 7 },
      { rank: 2, rupture_level: 0, guardian_dps_median: 99, ehp: 100 },
      { rank: 3, rupture_level: 195, ehp: 13 },
      deepest,
    ]),
    { ranked: 3, deepest, guardianDps: 5, simDps: 12, ehp: 13 },
  );
});

test('missing estimates stay unavailable for a different league or an archive', () => {
  const archived = { rank: 1, rupture_level: 175, sim_dps: 0 };
  assert.deepEqual(summarizeLadder([archived]), {
    ranked: 1,
    deepest: archived,
    guardianDps: null,
    simDps: null,
    ehp: null,
  });
  assert.equal(summarizeLadder([]).deepest, null);
});

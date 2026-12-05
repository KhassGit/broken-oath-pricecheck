import assert from 'node:assert/strict';
import { test } from 'node:test';
import { withSimSource } from '../ladderSimSource.mjs';

const provenance = {
  script: { url: 'https://builder.lilshrimper.dev/app.js?v=692', sha256: 'a'.repeat(64) },
  game_data: { apiBuild: 102, sha256: 'b'.repeat(64) },
};
const shared = { sim_dps: 200, guardian_dps_median: 120 };

test('only a same-snapshot estimate carries the recorded source through a live refresh', () => {
  const source = { revision: '692', patch: 102 };
  assert.deepEqual(withSimSource(provenance, shared).simSource, source);
  assert.deepEqual(withSimSource(provenance, shared, { guardian_dps_median: 130 }), {
    sim_dps: 200,
    guardian_dps_median: 130,
    simSource: source,
  });
  assert.equal(withSimSource(provenance, shared, { sim_dps: 300 }).simSource, null);
  assert.equal(withSimSource(provenance, shared, { sim_dps: null }).simSource, null);
});

test('older archives and incomplete provenance do not inherit a revision', () => {
  assert.equal(withSimSource(undefined, shared).simSource, null);
  assert.equal(withSimSource({ ...provenance, game_data: null }, shared).simSource, null);
  assert.equal(withSimSource(provenance, undefined, { guardian_dps_median: 120 }).simSource, null);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildFacets, matchesPicks, pickCounts } from '../pickRates.mjs';
test('one vote per profile and only supports linked to the selected skill', () => {
  const f = buildFacets({
    gear_keys: [
      ['ring', 'unique'],
      ['ring', 'unique'],
    ],
    skill_links: { slam: ['cold', 'cold'], dash: ['speed'] },
  });
  const selected = [{ kind: 'skill', id: 'slam', exclude: false }];
  assert.deepEqual(pickCounts([f], 'support', selected), [['cold', 1]]);
  assert.deepEqual(pickCounts([f], 'item'), [['unique', 1]]);
  assert.equal(
    matchesPicks(f, [...selected, { kind: 'support', id: 'speed', exclude: true }]),
    true,
  );
  assert.equal(
    matchesPicks(f, [...selected, { kind: 'item', id: 'unique', exclude: true }]),
    false,
  );
  assert.equal(buildFacets({}), null);
});

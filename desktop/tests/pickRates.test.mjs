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

test('main and other skill votes follow the DPS skill of each character', () => {
  const snapshot = {
    gear_keys: [],
    main_skill: 'slam',
    skill_links: { slam: ['area'], bolt: ['cold'], dash: ['speed'] },
  };
  const simulated = buildFacets({ ...snapshot, sim_skill: 'bolt', sim_dps: 120 });
  const reported = buildFacets(snapshot);
  assert.deepEqual(pickCounts([simulated, reported], 'main'), [
    ['bolt', 1],
    ['slam', 1],
  ]);
  assert.deepEqual([...simulated.other], ['slam', 'dash']);
  assert.deepEqual(
    pickCounts([simulated], 'support', [{ kind: 'main', id: 'bolt', exclude: false }]),
    [['cold', 1]],
  );
  assert.equal(matchesPicks(reported, [{ kind: 'other', id: 'slam', exclude: false }]), false);
});

import assert from 'node:assert/strict';
import test from 'node:test';
import { matchesStatGroups } from '../statGroups.mjs';

test('T0 accepts Riven listings with or without cached rank metadata', () => {
  const rule = { ids: ['defence_inc', 'riven95_defence_inc'], tier: 0, min: 116, max: '' };
  const groups = [{ type: 'AND', rules: [rule] }];
  assert.ok(matchesStatGroups({ riven95_defence_inc: [126] }, groups, {}));
  assert.ok(!matchesStatGroups({ defence_inc: [126] }, groups, { defence_inc: 1 }));
  assert.ok(!matchesStatGroups({ riven95_defence_inc: [115] }, groups, {}));
});

test('an exact tier excludes better, worse and unknown ranks at the same roll', () => {
  const groups = [
    {
      type: 'AND',
      rules: [{ ids: ['life', 'riven95_life'], min: '', max: '', tier: 2, exactTier: true }],
    },
  ];
  for (const rank of [1, 2, 3, undefined])
    assert.equal(matchesStatGroups({ life: [50] }, groups, { life: rank }), rank === 2);
  assert.equal(matchesStatGroups({ riven95_life: [50] }, groups), false);
});

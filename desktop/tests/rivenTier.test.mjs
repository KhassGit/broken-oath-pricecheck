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

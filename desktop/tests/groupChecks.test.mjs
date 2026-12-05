import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  isModifierChecked,
  groupCheckState,
  setGroupChecked,
  setModifierChecked,
} from '../pricecheck/groupChecks.mjs';
import { matchesStatGroups } from '../statGroups.mjs';

const rule = (id, disabled = false) => ({ ids: [id], min: 4, max: 10, disabled });

test('parent toggles all modifiers, without changing bounds or group type', () => {
  const group = { type: 'AND', rules: [rule('a'), rule('b', true)] };
  assert.equal(groupCheckState(group), 'mixed');
  assert.equal(matchesStatGroups({ a: [5] }, [group]), true);

  setGroupChecked(group, true);
  assert.equal(groupCheckState(group), 'on');
  assert.equal(matchesStatGroups({ a: [5] }, [group]), false);
  assert.equal(matchesStatGroups({ a: [5], b: [5] }, [group]), true);

  setGroupChecked(group, false);
  assert.equal(groupCheckState(group), 'off');
  assert.ok(group.rules.every((member) => member.disabled));
  assert.equal(matchesStatGroups({}, [group]), true);
  assert.deepEqual(
    group.rules.map(({ min, max }) => [min, max]),
    [
      [4, 10],
      [4, 10],
    ],
  );
});

test('child toggles update off, mixed and on in both directions', () => {
  const a = rule('a');
  const b = rule('b');
  const group = { type: 'NOT', rules: [a, b] };
  setModifierChecked(group, a, false);
  assert.equal(groupCheckState(group), 'mixed');
  setModifierChecked(group, b, false);
  assert.equal(groupCheckState(group), 'off');
  assert.equal(group.disabled, true);
  setModifierChecked(group, a, true);
  assert.equal(groupCheckState(group), 'mixed');
  setModifierChecked(group, b, true);
  assert.equal(groupCheckState(group), 'on');
  assert.equal(group.disabled, false);
});

test('older inactive saved group does not revive unselected children', () => {
  const a = rule('a');
  const b = rule('b');
  const group = { type: 'AND', disabled: true, rules: [a, b] };
  assert.equal(groupCheckState(group), 'off');
  assert.equal(isModifierChecked(group, b), false);
  setModifierChecked(group, a, true);
  assert.equal(groupCheckState(group), 'mixed');
  assert.equal(isModifierChecked(group, a), true);
  assert.equal(isModifierChecked(group, b), false);
  assert.equal(b.disabled, true);
  assert.equal(groupCheckState({ rules: [] }), 'off');
});

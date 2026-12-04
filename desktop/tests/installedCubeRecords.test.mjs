import test from 'node:test';
import assert from 'node:assert/strict';
import { mergeInstalledCubeRecords } from '../guides/installedCubeRecords.mjs';
import { cubeOps } from '../guides/craftSession.mjs';

const original = {
  id: 'red_reroll',
  recipe: 'Red Reawakening',
  family: 'Reds',
  op: 'RerollUnique',
  rules: { requires: 'Unique' },
  ingredients: 'Original cost',
  keeps: 'Original limits',
};
const rename = { ...original, recipe: 'Reroll a red' };

test('only a pure rename preserves the existing simulator route and curated text', () => {
  const [record] = mergeInstalledCubeRecords(
    [rename],
    [original],
    [{ ...original, ingredients: 'Curated cost' }],
  );
  assert.equal(record.recipe, 'Red Reawakening');
  assert.equal(record.displayRecipe, 'Reroll a red');
  assert.equal(record.ingredients, 'Curated cost');
  assert.ok(cubeOps.has(record.recipe));
});

test('a change to materials, retention, rules or record identity does not inherit the route', () => {
  for (const change of [
    { ingredients: 'Different cost' },
    { keeps: 'New restriction' },
    { rules: { requires: 'Rare' } },
    { id: 'new_red' },
  ]) {
    const [record] = mergeInstalledCubeRecords([{ ...rename, ...change }], [original], []);
    assert.equal(record.recipe, 'Reroll a red');
    assert.equal(record.displayRecipe, undefined);
    assert.ok(!cubeOps.has(record.recipe));
  }
});

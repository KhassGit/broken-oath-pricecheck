import test from 'node:test';
import assert from 'node:assert/strict';
import { mergeInstalledCubeRecords } from '../guides/installedCubeRecords.mjs';
import { craftStep, cubeOps, freshItem } from '../guides/craftSession.mjs';
import bundled from '../guides/cubeSource.json' with { type: 'json' };
import items from '../guides/cubeItems.json' with { type: 'json' };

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

test('five Patch 102 Quality descriptions match what the old simulator already retains', () => {
  const full = 'base, item level, sockets, runes, Quality';
  const gear = items.bases.find((row) => row.id === 'silk_helm_4');
  const idol = items.bases.find((row) => row.slot === 'Idol');
  const mod = {
    id: 'fixture',
    group: 'g',
    side: 'Prefix',
    families: ['QA'],
    weight: 1,
    tiers: { 1: [1, 1, 0, 0, 0, 1] },
  };
  for (const [id, title, keeps, base, rarity] of [
    ['item_reforge', 'Reroll by family', full, gear, 'Rare'],
    ['item_imbue', 'Make magic', 'base, item level, Quality', gear, 'Normal'],
    [
      'item_gearfuse',
      'Three magic to rare',
      "the lowest one's base, item level, Quality",
      gear,
      'Magic',
    ],
    ['item_awaken', 'Magic to rare', full, idol, 'Magic'],
    ['item_reroll', 'Reroll all mods', full, idol, 'Magic'],
  ]) {
    const source = bundled.find((row) => row.id === id);
    const current = { ...source, recipe: title, keeps };
    const [record] = mergeInstalledCubeRecords([current], bundled, bundled);
    assert.equal(record.recipe, source.recipe);
    assert.equal(record.displayRecipe, title);
    assert.equal(record.keeps, keeps);
    assert.ok(cubeOps.has(record.recipe));
    const input = { ...freshItem(base.id), rarity, quality: 20 };
    assert.equal(craftStep(input, record, base, [mod], { family: 'QA' }, () => 0).quality, 20);
    const [materialChange] = mergeInstalledCubeRecords(
      [{ ...current, ingredients: 'Different cost' }],
      bundled,
      bundled,
    );
    assert.equal(materialChange.recipe, title);
    const [retentionChange] = mergeInstalledCubeRecords(
      [{ ...current, keeps: keeps + ', extra' }],
      bundled,
      bundled,
    );
    assert.equal(retentionChange.recipe, title);
  }
  const socket = bundled.find((row) => row.id === 'item_socket');
  const [unreviewed] = mergeInstalledCubeRecords(
    [{ ...socket, recipe: 'Add a socket', ingredients: 'New requirements' }],
    bundled,
    bundled,
  );
  assert.equal(unreviewed.recipe, 'Add a socket');
});

test('the Socket Boring count is unchanged and the two-rune Blank Slate action stays separate', () => {
  const source = bundled.find((row) => row.id === 'item_socket');
  const current = {
    ...source,
    recipe: 'Add a socket',
    ingredients:
      'a magic or rare weapon, body armour, helmet or shield + 1 rune + 1 jewel (2 runes = Blank Slate, wipes every line)',
  };
  const [record] = mergeInstalledCubeRecords([current], bundled, bundled);
  assert.equal(record.recipe, 'Socket Boring');
  assert.equal(record.displayRecipe, 'Add a socket');
  assert.deepEqual(record.rules, { Jewels: 1, Runes: 1 });
  const base = items.bases.find((row) => row.id === 'silk_helm_4');
  const input = {
    ...freshItem(base.id),
    rarity: 'Magic',
    quality: 20,
    rows: [{ id: 'existing' }],
  };
  const first = craftStep(input, record, base, []);
  const second = craftStep(first, record, base, []);
  assert.equal(second.sockets, 2);
  assert.equal(second.rarity, 'Magic');
  assert.equal(second.quality, 20);
  assert.deepEqual(second.rows, input.rows);
  assert.throws(() => craftStep(second, record, base, []), /Socket limit/);
  const rare = craftStep({ ...input, rarity: 'Rare' }, record, base, []);
  assert.equal(rare.sockets, 1);
  assert.throws(() => craftStep(rare, record, base, []), /Socket limit/);
  const [wrongRule] = mergeInstalledCubeRecords(
    [{ ...current, rules: { Jewels: 0, Runes: 2 } }],
    bundled,
    bundled,
  );
  assert.equal(wrongRule.recipe, 'Add a socket');
});

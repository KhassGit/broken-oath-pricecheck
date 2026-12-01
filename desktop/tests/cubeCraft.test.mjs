import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fits, simulateCraft } from '../guides/cubeCraft.mjs';
const catalog = JSON.parse(readFileSync(new URL('../guides/cubeItems.json', import.meta.url)));
test('A T0 curse donor transfers to Ashen Crown but duplicates Dreadcrown', () => {
  const mod = catalog.mods.find((m) => m.id === 'curse_effect');
  for (const name of ['Ashen Crown', 'Dreadcrown']) {
    const unique = catalog.uniques.find((u) => u.name === name);
    const base = catalog.bases.find((b) => b.id === unique.base);
    const result = simulateCraft({
      recipe: 'Vowbinding: a Vow',
      rows: [],
      pools: { Prefix: [], Suffix: [] },
      unique,
      uniqueLines: [],
      mods: catalog.mods.filter((m) => fits(m, base)),
      donors: [{ ...mod, tier: 0, roll: 22 }],
    });
    if (name === 'Dreadcrown') assert.equal(result.error, 'ineligible');
    else assert.equal(result.lines[0].text, '22% increased effect of your Curses');
  }
});

test('Release consumes one red rune and removes only the newest Vow', async () => {
  const { craftStep, freshItem } = await import('../guides/craftSession.mjs');
  const unique = catalog.uniques[0];
  const base = catalog.bases.find((b) => b.id === unique.base);
  const item = {
    ...freshItem(base.id),
    rarity: 'Unique',
    unique: unique.id,
    rows: [
      { id: 'later', vow: 3 },
      { id: 'first', vow: 1 },
      { id: 'second', vow: 2 },
    ],
  };
  const recipe = { category: 'cube', recipe: 'Vowbinding: Release' };
  const result = craftStep(item, recipe, base, [], { uniques: [unique] }, () => 0.5);
  assert.deepEqual(
    result.rows.map((r) => r.vow),
    [1, 2],
  );
  assert.equal(result.spent['Red rune'], 1);
  assert.equal(item.rows.length, 3);
  assert.throws(
    () => craftStep({ ...item, rows: [] }, recipe, base, [], { uniques: [unique] }, () => 0.5),
    /Requires a unique with a Vow/,
  );
});

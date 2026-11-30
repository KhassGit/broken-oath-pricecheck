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

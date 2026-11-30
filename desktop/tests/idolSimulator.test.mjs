import test from 'node:test';
import assert from 'node:assert/strict';
import data from '../guides/idolRolls.json' with { type: 'json' };
import { eligiblePool, rollLine, tierChances } from '../guides/idolSimulator.mjs';
test('ordinary idol probabilities normalize for all bases, levels and sides', () => {
  for (const b of data.bases)
    for (const level of [20, 56, 70, 84])
      for (const side of ['Prefix', 'Suffix']) {
        const pool = eligiblePool(data.mods, b.tag, level, side);
        if (!pool.length) {
          assert.deepEqual([b.tag, level, side], ['IdolGrand', 20, 'Prefix']);
          continue;
        }
        const chances = pool.flatMap((m) => tierChances(pool, m));
        assert.ok(Math.abs(chances.reduce((sum, t) => sum + t.chance, 0) - 1) < 1e-9);
        assert.ok(chances.every((t) => t.ilvl <= level && t.min <= t.max));
        for (const value of [0, 0.999999]) assert.ok(rollLine(pool, () => value).text);
      }
  const pool = eligiblePool(data.mods, 'Idol1', 84, 'Prefix');
  const t1 = tierChances(
    pool,
    pool.find((m) => m.id === 'idol_life_s'),
  )[0];
  assert.ok(Math.abs(t1.chance - (1 / 10) * (250 / 1460)) < 1e-10);
});

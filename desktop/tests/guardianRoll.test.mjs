import { test } from 'node:test';
import assert from 'node:assert/strict';
import { guardianRoll } from '../guides/guardianRoll.mjs';
const items = [
  { level: 18, weight: 70 },
  { level: 36, weight: 40 },
  { level: 54, weight: 25 },
];
test('ordinary Void Archon rolls exclude out-of-reach uniques before distributing probability', () => {
  const inputs = { hero: 54, monster: 54, itemLevel: 54, rarity: 0, sigilBonus: 0 };
  const base = guardianRoll(items, inputs);
  assert.deepEqual(
    base.items.map((x) => x.chance),
    [0, 0, base.chance],
  );
  assert.ok(Math.abs(base.chance - 0.000315575) < 1e-12);
  assert.equal(guardianRoll(items, { ...inputs, hero: 92, itemLevel: 84 }).chance, 0);
  assert.equal(guardianRoll(items, { ...inputs, itemLevel: 53 }).chance, 0);
  assert.equal(guardianRoll(items, { ...inputs, rarity: 100 }).chance, 2 * base.chance);
  assert.equal(guardianRoll(items, { ...inputs, sigilBonus: 25 }).chance, 1.25 * base.chance);
});

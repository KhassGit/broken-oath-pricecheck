import test from 'node:test';
import assert from 'node:assert/strict';
import { gearMedians } from '../pricecheck/useLadderValues.mjs';

test('ladder gear values keep variants separate and require a conversion quote', () => {
  const snapshot = {
    today: {
      time: '2026-11-30',
      rows: [
        ['ring', 'x', 'Unique', 'Ring', 'gloomsilver', 200, 100, 8],
        ['ring', 'x_primal', 'Unique', 'Ring', 'rivenstone', 34, 10, 1],
      ],
    },
  };
  const prices = gearMedians(snapshot, { rivenstone: { rate: 100 } });
  assert.deepEqual(
    [...prices.values()].map((p) => p.value),
    [2, 34],
  );
  assert.equal(gearMedians(snapshot, {}).size, 1);
});
import { compareGearValues } from '../pricecheck/useLadderValues.mjs';

test('value ordering ranks every hero before pagination and leaves missing prices last', () => {
  const heroes = Array.from({ length: 105 }, (_, i) => ({ hero: String(i), rank: i + 1 }));
  const values = Object.fromEntries(
    heroes.slice(1).map((h) => [h.hero, { count: 1, value: h.rank }]),
  );
  const sorted = (ascending) =>
    [...heroes].sort((a, b) => compareGearValues(a, b, values, ascending));
  assert.equal(sorted(false)[0].rank, 105);
  assert.equal(sorted(true)[0].rank, 2);
  assert.equal(sorted(true).at(-1).rank, 1);
});

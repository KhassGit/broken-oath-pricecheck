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

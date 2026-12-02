import { test } from 'node:test';
import assert from 'node:assert/strict';
process.env.TZ = 'UTC';
import { lootEstimate } from '../personal/lootEstimate.mjs';
test('HUD values only recent pickups with fresh comparable prices', () => {
  const now = 1000 * 60000,
    date = new Date(now).toISOString();
  const session = {
    coins: { gold: { gain: 100 }, rivenstone: { gain: 1 } },
    minutes: { 940: { gold: 80 }, 941: { gold: 20 }, 1000: { rivenstone: 1 } },
    itemMinutes: { 999: { chase: 1, unique: 2 } },
    marketSales: { rivenstone: 100 },
  };
  const quotes = {
    coins: { gold: { rate: 0.01 } },
    items: { chase: { low: 18, high: 90, sellers: 2 }, unique: { rate: 2 } },
  };
  const s = lootEstimate([session], quotes, date, now);
  assert.equal(s.hour, 5.2);
  assert.equal(s.total, 6);
  assert.equal(s.unknown, 1);
  assert.equal(lootEstimate([session], quotes, date, now + 3600000).hour, 0);
  assert.equal(
    lootEstimate([session], quotes, new Date(now - 7 * 3600000).toISOString(), now).hour,
    1,
  );
  assert.equal(
    lootEstimate([{ coins: {}, itemMinutes: { 999: { chase: 1 } } }], quotes, date, now).hour,
    null,
  );
});
import { historicalFloors } from '../personal/historicalFloors.mjs';
test('historical thin market reference counts distinct days, excludes rare equipment', () => {
  const now = Date.UTC(2026, 11, 2, 12);
  const snapshots = [1, 1, 2, 3, 9].map((days, i) => ({
    time: new Date(now - days * 86400000 + i * 60000).toISOString(),
    exchange: { rivenstone: 100 },
    rows: [
      ['wand', 'artifact', 'Unique', '', 'gloomsilver', 0, 2000],
      ['rune_fe', '', 'Normal', '', 'rivenstone', 0, 2],
      ['wand', '', 'Rare', '', 'rivenstone', 0, 80],
    ],
  }));
  const refs = historicalFloors(snapshots, now);
  assert.deepEqual(refs, { artifact: { rate: 20, days: 3 }, rune_fe: { rate: 2, days: 3 } });
  assert.deepEqual(historicalFloors(snapshots.slice(0, 3), now).artifact, { last: 20, days: 2 });
});

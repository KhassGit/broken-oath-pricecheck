import test from 'node:test';
import assert from 'node:assert/strict';
import { loadHistory } from '../history.js';
import { historicalFloors } from '../personal/historicalFloors.mjs';

test('partial history rows preserve available prices and usable loot floors', async (t) => {
  const time = Date.UTC(2026, 11, 3);
  const rows = [
    null,
    {},
    [null, '', 'Normal', '', 'rivenstone', 1, 1],
    ['base', 'ring', 'Unique', '', 'rivenstone', null, 7],
    ['base', '', 'Normal', '', 'gold', 0, null],
  ];
  globalThis.window = { oath: { leagueState: () => ({ marketLeague: { id: 'am1-sc-trade' } }) } };
  t.after(() => {
    delete globalThis.window;
  });
  t.mock.method(globalThis, 'fetch', async () => ({
    ok: true,
    json: async () => ({ sample: { time, directQuotes: true, rows } }),
  }));
  const history = await loadHistory();
  assert.deepEqual(history[new Date(time).toISOString()].rows, rows.slice(-2));
  assert.deepEqual(historicalFloors(history, time).ring, { last: 7, days: 1 });
});

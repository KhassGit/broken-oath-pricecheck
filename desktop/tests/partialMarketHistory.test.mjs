import test from 'node:test';
import assert from 'node:assert/strict';
import { historyPeriod, loadHistory, medianChange } from '../history.js';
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

test('hourly history survives a daily feed failure and a failed empty response can retry', async (t) => {
  let recover = false;
  globalThis.window = { oath: { leagueState: () => ({ marketLeague: { id: 'am1-hc-trade' } }) } };
  t.after(() => {
    delete globalThis.window;
  });
  t.mock.method(globalThis, 'fetch', async (url) => {
    if (url.endsWith('/history.json')) throw Error('Daily feed unavailable');
    return {
      ok: true,
      json: async () =>
        recover
          ? {
              sample: {
                time: '2026-12-03T08:00:00Z',
                directQuotes: true,
                rows: [['base', '', 'Normal', '', 'gold', 3, 2]],
              },
            }
          : {},
    };
  });
  await assert.rejects(loadHistory(), /Daily feed unavailable/);
  recover = true;
  const history = await loadHistory();
  assert.equal(history['2026-12-03T08:00:00.000Z'].rows[0][6], 2);
});

test('live chart windows expire stale quotes while archived windows end at the last snapshot', () => {
  const dates = ['2026-12-01T10:00:00Z', '2026-12-02T10:00:00Z'];
  const now = Date.parse('2026-12-03T10:00:00Z');
  assert.deepEqual(historyPeriod(dates, 1, now, false), []);
  assert.deepEqual(historyPeriod(dates, 1, now, true), dates.slice(-1));
  assert.deepEqual(historyPeriod([...dates, '2026-12-04T10:00:00Z'], 7, now, false), dates);
});

test('median change compares distinct quotes within the window and skips missing medians', () => {
  const end = Date.UTC(2026, 11, 3);
  const pts = [0, 1, 2, 3].map((hours) => [
    (end - (3 - hours) * 3600000) / 86400000,
    [null, 8, 12, 16][hours],
  ]);
  assert.equal(medianChange(pts, 16, end, end, 1), 100);
  assert.equal(medianChange(pts.slice(-1), 16, end, end, 1), null);
  assert.equal(medianChange(pts, 0, end, end, 1), -100);
  assert.equal(medianChange(pts, 16, end - 86400000, end, 1), null);
  assert.equal(medianChange(pts, 16, end + 1, end, 1), null);
  assert.equal(medianChange([[pts[0][0], 0]], 16, end, end, 1), null);
});

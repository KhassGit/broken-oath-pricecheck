import { test } from 'node:test';
import assert from 'node:assert/strict';
import { recentIncome } from '../personal/income.mjs';
test('HUD hourly rate uses five minute buckets and expires during idle time', () => {
  const sessions = [
    { minutes: { 100: { gold: 20 }, 101: { gold: 5 } } },
    { minutes: { 100: { gold: 5 } } },
  ];
  for (const [minute, expected] of [
    [101, 360],
    [105, 60],
    [106, 0],
  ]) {
    const rate = recentIncome(sessions, {}, 'gold', minute * 60000);
    assert.equal(rate.perHour, expected);
    assert.equal(rate.points.at(-1)[1], expected);
  }
  assert.equal(
    recentIncome(sessions, { rivenstone: { goldAsk: 10 } }, null, 101 * 60000).perHour,
    36,
  );
});

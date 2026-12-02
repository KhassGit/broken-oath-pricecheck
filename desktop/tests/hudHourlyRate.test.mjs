import { test } from 'node:test';
import assert from 'node:assert/strict';
import { recentIncome } from '../personal/income.mjs';
test('HUD hourly rate uses a full hour and expires during idle time', () => {
  const sessions = [
    { minutes: { 100: { gold: 20 }, 101: { gold: 5 } } },
    { minutes: { 100: { gold: 5 } } },
  ];
  for (const [minute, expected] of [
    [101, 30],
    [160, 5],
    [161, 0],
  ]) {
    const rate = recentIncome(sessions, {}, 'gold', minute * 60000);
    assert.equal(rate.perHour, expected);
    assert.equal(rate.points.at(-1)[1], expected);
  }
  assert.equal(
    recentIncome(sessions, { rivenstone: { goldAsk: 10 } }, null, 101 * 60000).perHour,
    3,
  );
});

test('first pickup after reset uses the same full-hour window for every currency', () => {
  for (const [id, quantity] of Object.entries({
    gold: 25000,
    gloomsilver: 3,
    rivenstone: 1,
    ember: 10,
  })) {
    const sessions = [{ minutes: { 100: { [id]: quantity } } }];
    assert.equal(recentIncome(sessions, {}, id, 6000000).perHour, quantity);
    assert.equal(recentIncome(sessions, {}, id, 9600000).perHour, 0);
  }
});

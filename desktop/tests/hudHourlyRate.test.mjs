import { test } from 'node:test';
import assert from 'node:assert/strict';
process.env.TZ = 'UTC';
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

test('live Moscow pickups use the game clock while quotes keep real UTC time', async () => {
  const { lootEstimate } = await import('../personal/lootEstimate.mjs');
  process.env.TZ = 'Europe/Moscow';
  try {
    const now = Date.parse('2026-12-02T08:50:00Z');
    const minute = Date.UTC(2026, 11, 2, 11, 50) / 60000;
    const farm = {
      minutes: { [minute]: { gloomsilver: 6 } },
      itemMinutes: { [minute]: { idol: 1 } },
    };
    assert.equal(recentIncome([farm], {}, 'gloomsilver', now).perHour, 6);
    const estimate = lootEstimate(
      [farm],
      { coins: { gloomsilver: { rate: 1 } }, items: { idol: { rate: 2 } } },
      new Date(now).toISOString(),
      now,
    );
    assert.equal(estimate.hour, 8);
    assert.equal(recentIncome([farm], {}, 'gloomsilver', now + 3600000).perHour, 0);
  } finally {
    process.env.TZ = 'UTC';
  }
});

test('HUD does not double-count the same wall minute during the Lord Howe fall-back', async () => {
  const { gameLogMinute } = await import('../personal/income.mjs');
  process.env.TZ = 'Australia/Lord_Howe';
  try {
    const earlier = Date.parse('2026-04-04T14:35:00Z') / 60000;
    const repeated = Date.parse('2026-04-04T15:05:00Z') / 60000;
    const now = Date.parse('2026-04-04T15:10:00Z');
    assert.equal(gameLogMinute(earlier), gameLogMinute(repeated));
    const key = gameLogMinute(repeated);
    const farm = { minutes: { [key]: { gold: 9 } } };
    assert.equal(recentIncome([farm], {}, 'gold', now).perHour, 9);
    assert.equal(recentIncome([farm], { rivenstone: { goldAsk: 3 } }, null, now).perHour, 3);
    assert.equal(recentIncome([farm], {}, 'gold', (repeated + 60) * 60000).perHour, 0);
  } finally {
    process.env.TZ = 'UTC';
  }
});

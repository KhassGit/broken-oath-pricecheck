import assert from 'node:assert/strict';
import test from 'node:test';
import { selectMarketSnapshot } from '../marketSnapshot.mjs';

const leagueId = 'am2-sc-trade';
const liveAt = '2026-12-05T05:42:00Z';
const saved = {
  time: '2026-12-05T05:35:00Z',
  rows: [['item', '', 'Rare', 'Boots', 'gold', 9, 8, 5]],
  capped: true,
};
const live = { date: liveAt, marketRows: [], lootQuotes: { league: leagueId }, capped: false };

test('only usable data from the selected league takes precedence over that league’s history', () => {
  for (const bad of [
    { ...live, date: '' },
    { ...live, lootQuotes: { league: 'am1-sc-trade' } },
    { ...live, lootQuotes: { league: leagueId, offline: true } },
    { ...live, lootQuotes: { manual: true } },
    { ...live, marketRows: undefined },
  ])
    assert.deepEqual(selectMarketSnapshot(bad, saved, leagueId), saved);
  assert.equal(selectMarketSnapshot(live, saved, undefined), null);
  assert.equal(selectMarketSnapshot(null, { ...saved, time: 'invalid' }, leagueId), null);
});

test('a successful empty snapshot is authoritative and retains its own timestamp and cap', () => {
  assert.deepEqual(selectMarketSnapshot(live, saved, leagueId), {
    time: liveAt,
    rows: [],
    capped: false,
  });
});

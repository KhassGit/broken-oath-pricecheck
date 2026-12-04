import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import snapshots from '../personal/leagueSnapshots.cjs';
import settings from '../leagueSettings.cjs';

test('a fresh replay uses a distinct snapshot without adopting unverifiable history', async (t) => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'league-snapshot-'));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const legacy = path.join(dir, 'personal-stats-old-sc-trade.json');
  const data = JSON.stringify({
    sessions: { rotated: { coins: { gold: { gain: 900 } } } },
    settings: { scale: 0.9 },
  });
  await fs.writeFile(legacy, data);
  const first = await snapshots.readLeagueSnapshots(dir, 'old-sc-trade', { scale: 1 });
  assert.deepEqual(first.legacyFiles, [legacy]);
  assert.deepEqual(first.state.sessions, {});
  assert.equal(first.state.settings.scale, 0.9);
  assert.notEqual(first.file, legacy);
  await fs.writeFile(
    first.file,
    JSON.stringify({ ...first.state, sessions: { retained: { coins: { gold: { gain: 100 } } } } }),
  );
  const reopened = await snapshots.readLeagueSnapshots(dir, 'old-sc-trade', { scale: 1 });
  assert.equal(reopened.state.sessions.retained.coins.gold.gain, 100);
  assert.equal(await fs.readFile(legacy, 'utf8'), data);
});

test('an ended public league remains selectable after leaving discovery', async (t) => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'league-archive-'));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const old = 'old-sc-trade',
    next = 'new-sc-trade';
  const handler = {},
    event = {};
  const rows = [
    { id: old, name: 'Old', trade: true, starts_at: '2000-01-01', ends_at: '2001-01-01' },
    { id: next, name: 'New', trade: true, starts_at: '2020-01-01', ends_at: '2099-01-01' },
  ];
  let feed = rows;
  t.mock.method(globalThis, 'fetch', async () => ({
    ok: true,
    json: async () => ({ leagues: feed }),
  }));
  const start = () =>
    settings.loadLeagueSettings(
      { getPath: () => dir, relaunch() {}, quit() {} },
      { on: (key, f) => f(event), handle: (key, f) => (handler[key] = f) },
      async () => ({}),
    );
  assert.equal((await start()).id, next);
  feed = [rows[1]];
  const current = await start();
  assert.equal(current.id, next);
  assert.ok(current.publicIds.includes(old));
  assert.equal(event.returnValue.options.find((row) => row.id === old).archived, true);
  await handler['league-select'](null, old);
  assert.equal((await start()).reportId, old);
});

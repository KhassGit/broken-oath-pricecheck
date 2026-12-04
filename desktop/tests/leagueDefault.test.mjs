import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import settings from '../leagueSettings.cjs';
test('freshest active SC Trade wins over a stale automatic selection and keeps known SSF choices', async (t) => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'league-default-'));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const file = path.join(dir, 'league-selection.json');
  const league = (id, start, end = '2099-01-01') => ({
    id,
    name: id,
    trade: !id.endsWith('ssf'),
    hardcore: id.includes('-hc-'),
    starts_at: start,
    ends_at: end,
  });
  const leagues = [
    league('old-sc-trade', '2000-01-01', '2001-01-01'),
    league('overlap-sc-trade', '2000-01-01'),
    league('new-hc-trade', '2022-01-01'),
    league('new-sc-ssf', '2022-01-01'),
    league('future-sc-trade', '2090-01-01'),
    league('new-sc-trade', '2021-01-01'),
  ];
  let response = { ok: false };
  t.mock.method(globalThis, 'fetch', async () => response);
  for (const selected of [undefined, 'old-sc-trade', 'new-sc-ssf', 'local:TEST01']) {
    if (selected === 'local:TEST01') {
      response = {
        ok: true,
        json: async () => ({ leagues: leagues.filter((row) => row.hardcore || !row.trade) }),
      };
    }
    await fs.writeFile(file, JSON.stringify({ leagues, selected, codes: ['TEST01'] }));
    let state;
    const current = await settings.loadLeagueSettings(
      { getPath: () => dir },
      {
        on: (k, f) => {
          const event = {};
          f(event);
          state = event.returnValue;
        },
        handle() {},
      },
      async () => ({}),
    );
    assert.equal(current.id, selected === 'local:TEST01' ? selected : 'new-sc-trade');
    assert.equal(state.marketLeague.id, 'new-sc-trade');
    assert.equal(current.marketLeague.id, state.marketLeague.id);
    assert.equal(state.marketLeague.name, 'new-sc-trade · SC Trade');
    if (current.private) assert.equal(current.name, 'Private · TEST01');
    assert(state.options.some((x) => x.id === 'new-sc-ssf' && !x.trade));
  }
});

test('same-name Alpha Online seasons show versions without changing IDs or selection', async (t) => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'league-names-'));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const rows = [1, 2].flatMap((version) =>
    [false, true].map((hardcore) => ({
      id: 'am' + version + (hardcore ? '-hc-trade' : '-sc-trade'),
      name: 'Alpha Online',
      season: 'alpha-main-' + version,
      trade: true,
      hardcore,
      starts_at: version === 1 ? '2000-01-01' : '2020-01-01',
      ends_at: version === 1 ? '2020-01-01' : '2099-01-01',
    })),
  );
  let online = false;
  const event = {};
  t.mock.method(globalThis, 'fetch', async () => ({
    ok: online,
    json: async () => ({ leagues: rows }),
  }));
  const load = () =>
    settings.loadLeagueSettings(
      { getPath: () => dir },
      { on: (_, fn) => fn(event), handle() {} },
      async () => ({}),
    );
  assert.equal((await load()).displayName, 'Alpha Online v1 · SC Trade');
  online = true;
  const active = await load();
  assert.equal(active.id, 'am2-sc-trade');
  assert.equal(active.name, 'Alpha Online · SC Trade');
  assert.equal(active.displayName, 'Alpha Online v2 · SC Trade');
  assert.deepEqual(
    event.returnValue.options.map(({ id, displayName }) => [id, displayName]),
    [
      ['am1-sc-trade', 'Alpha Online v1 · SC Trade'],
      ['am1-hc-trade', 'Alpha Online v1 · HC Trade'],
      ['am2-sc-trade', 'Alpha Online v2 · SC Trade'],
      ['am2-hc-trade', 'Alpha Online v2 · HC Trade'],
    ],
  );
});

test('SSF uses the same season and difficulty public market without changing personal identity', async (t) => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'league-ssf-'));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const leagues = ['am1-hc-trade', 'am2-hc-trade', 'am2-hc-ssf', 'am2-sc-ssf'].map((id) => ({
    id,
    name: 'Alpha Online',
    trade: id.endsWith('-trade'),
    hardcore: id.includes('-hc-'),
  }));
  t.mock.method(globalThis, 'fetch', async () => ({ ok: false }));
  for (const [selected, expected] of [
    ['am2-hc-ssf', 'am2-hc-trade'],
    ['am2-sc-ssf', undefined],
  ]) {
    await fs.writeFile(
      path.join(dir, 'league-selection.json'),
      JSON.stringify({ leagues, selected, manual: true }),
    );
    const current = await settings.loadLeagueSettings(
      { getPath: () => dir },
      { on() {}, handle() {} },
      async () => ({}),
    );
    assert.equal(current.id, selected);
    assert.equal(current.reportId, selected);
    assert.equal(current.marketLeague?.id, expected);
    assert.match(current.displayName, /Alpha Online v2.*SSF/);
  }
});

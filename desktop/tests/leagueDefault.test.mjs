import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import settings from '../leagueSettings.cjs';
test('freshest active SC Trade wins over a stale automatic selection and SSF is hidden offline', async (t) => {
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
    assert(!state.options.some((x) => x.id.endsWith('-ssf')));
  }
});

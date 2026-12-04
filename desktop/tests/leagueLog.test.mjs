import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import logs from '../personal/leagueLog.cjs';

const line = (message) => '[2026.12.04-10.00.01:000]LogBrokenOath: Display: ' + message + '\n';
const bound = (id) => line('AtlasAcct1: character bound in league ' + id);
const hero = line('COOP: my hero SameHero (Mage) loaded, record packed');
const gold = (amount) => line('Pouch1: gold 0 -> ' + amount + ' (+' + amount + ')');
const total = (state) =>
  Object.values(state.sessions).reduce((sum, s) => sum + (s.coins.gold?.gain || 0), 0);

test('partitions a shared log by game binding, not selected league or character name', async (t) => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'binding-replay-'));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const file = path.join(dir, 'BrokenOath.log');
  const old = 'old-sc-trade';
  const next = 'new-sc-trade';
  const unknown = 'unknown-sc-trade';
  const publicIds = [old, next];
  await fs.writeFile(
    file,
    'x'.repeat(520) +
      '\n' +
      gold(7) +
      bound(old) +
      hero +
      gold(100) +
      bound(next) +
      hero +
      gold(900) +
      bound(unknown).slice(0, -1),
  );
  async function scan(prior) {
    let index = prior;
    do index = await logs.scanBindings(file, index, 61);
    while (index.offset < index.size);
    return index;
  }
  const a = { sessions: {} },
    b = { sessions: {} };
  let index = await scan();
  assert.equal((await logs.ingestLeagueLog(file, index, b, { id: next, publicIds })).current, null);
  assert.equal(total(b), 900);
  await fs.appendFile(file, '\n' + hero + gold(2000));
  index = await scan(index);
  assert.equal((await logs.ingestLeagueLog(file, index, a, { id: old, publicIds })).current, null);
  assert.equal((await logs.ingestLeagueLog(file, index, b, { id: next, publicIds })).current, null);
  assert.deepEqual([total(a), total(b), total(b.unassigned)], [100, 900, 2007]);
  assert.equal(Object.values(a.sessions)[0].hero.name, 'SameHero');
  assert.equal(Object.values(b.sessions)[0].hero.name, 'SameHero');
  assert.equal(
    (await logs.ingestLeagueLog(file, index, b, { id: next, publicIds })).changed,
    false,
  );
});

test('rift completion does not cross a binding change, even for the same hero', async (t) => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'binding-rift-'));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const file = path.join(dir, 'BrokenOath.log');
  const begin = line('SigTel96: Rift start slotted 0 pouch 0 core 0');
  const finish = [
    '[2026.12.04-10.00.02:000]LogBrokenOath: Telemetry: zone_exit Rift reason leave deaths 0',
    '[2026.12.04-10.00.02:010]LogBrokenOath: Telemetry: zone_exit clock (r78) seconds 8 game_s 8 wall_s 8',
    '',
  ].join('\n');
  await fs.writeFile(
    file,
    'x'.repeat(520) +
      '\n' +
      bound('old-sc-trade') +
      hero +
      begin +
      bound('unknown-sc-trade') +
      hero +
      finish +
      bound('new-sc-trade') +
      hero +
      begin +
      finish,
  );
  const index = await logs.scanBindings(file);
  const a = { sessions: {} },
    b = { sessions: {} };
  const publicIds = ['old-sc-trade', 'new-sc-trade'];
  await logs.ingestLeagueLog(file, index, a, { id: 'old-sc-trade', publicIds });
  await logs.ingestLeagueLog(file, index, b, { id: 'new-sc-trade', publicIds });
  const visits = (state) => Object.values(state.sessions).flatMap((s) => s.visits || []);
  assert.equal(visits(a).length, 0);
  assert.equal(visits(a.unassigned).length, 0);
  assert.equal(visits(b).length, 1);
});

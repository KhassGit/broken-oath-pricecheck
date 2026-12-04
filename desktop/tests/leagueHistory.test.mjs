import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import settings from '../leagueSettings.cjs';
import history from '../personal/leagueHistory.cjs';
import log from '../personal/log.cjs';
import { visitEstimate, lootEstimate } from '../personal/lootEstimate.mjs';
import { rivenRate } from '../personal/income.mjs';

test('private A → B → A isolates visits in a shared log and persists independent manual quotes', async (t) => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'league-check-'));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  t.mock.method(globalThis, 'fetch', async () => ({ ok: false }));
  const file = path.join(dir, 'BrokenOath.log');
  await fs.writeFile(file, 'x'.repeat(520) + '\n');
  const handlers = {};
  const start = () =>
    settings.loadLeagueSettings(
      { getPath: () => dir, relaunch() {}, quit() {} },
      { on() {}, handle: (k, v) => (handlers[k] = v) },
      () => history.logBoundary(file),
    );
  const choose = (...args) => handlers['league-select'](null, ...args);
  const rates = (gold, gloomsilver) => handlers['league-rates'](null, { gold, gloomsilver });
  async function run(n) {
    const messages = [
      'Display: TelLevel96: zone_enter L_Zone_Rift',
      'Display: SigTel96: Rift start slotted 0 pouch 0 core 0',
      'Display: UXQ r60: Dragonling grabs 1000 gold - pickup_gold',
      'Display: UXQ r60: Dragonling grabs gloomsilver:100 gold - pickup_gold',
      'Telemetry: zone_exit Rift reason leave deaths 0',
      'Telemetry: zone_exit clock (r78) seconds 8 game_s 8 wall_s 8',
    ];
    await fs.appendFile(
      file,
      messages
        .map((m, i) => '[2026.12.02-10.0' + n + '.01:00' + i + ']LogBrokenOath: ' + m + '\n')
        .join(''),
    );
  }
  const pub = await start();
  await choose(null, 'AAAAAA');
  const a = await start();
  assert.equal(a.marketLeague.id, 'am1-sc-trade');
  assert.equal(pub.marketLeague.id, pub.id);
  await rates(1000, 100);
  assert.throws(() => rates(2000, 0), /Invalid rate/);
  assert.equal(a.rates().gold, 1000);
  assert.equal(a.rates().gloomsilver, 100);
  const settingsFile = path.join(dir, 'league-selection.json');
  await fs.mkdir(settingsFile + '.tmp');
  await assert.rejects(choose(null, 'FAILED'));
  await fs.rmdir(settingsFile + '.tmp');
  await rates(1000, 100);
  const afterFailure = JSON.parse(await fs.readFile(settingsFile, 'utf8'));
  assert.deepEqual(afterFailure.codes, ['AAAAAA']);
  assert.equal(afterFailure.periods.at(-1).id, a.id);
  await run(1);
  await choose(null, 'BBBBBB');
  const b = await start();
  await rates(2000, 200);
  await run(2);
  await choose(a.id);
  const back = await start();
  await run(3);
  assert.equal(a.reportId, back.reportId);
  assert.notEqual(b.reportId, a.reportId);
  assert(!a.reportId.includes('AAAAAA'));
  for (const [league, count, total] of [
    [back, 2, 2],
    [b, 1, 1],
    [pub, 0, 0],
  ]) {
    const state = { sessions: {} };
    for (const seg of history.segments(back.periods, league.id))
      while (await log.ingest(file, state, seg)) {
        // Drain every chunk of this segment before inspecting the visits.
      }
    const visits = Object.values(state.sessions).flatMap((s) => s.visits || []);
    assert.equal(visits.length, count);
    const market = history.privateMarket(null, league.rates());
    for (const v of visits) {
      assert.equal(visitEstimate(v, market.lootQuotes, '2000-01-01').value, total);
      assert.equal(
        lootEstimate([{ coins: v.pickups.coins }], market.lootQuotes, '2000-01-01').total,
        total,
      );
      assert.equal(rivenRate('gold', market.exchange), market.lootQuotes.coins.gold.rate);
    }
  }
  await choose(pub.id);
  const saved = JSON.parse(await fs.readFile(path.join(dir, 'league-selection.json'), 'utf8'));
  assert.equal(saved.manual, false);
});

test('private visits use matching SC item prices and keep manual currency rates when public prices expire', () => {
  const league = { id: 'public-sc-trade', name: 'Public SC Trade', trade: true };
  const now = Date.now();
  const catalog = {
    date: new Date(now).toISOString(),
    lootQuotes: { league: league.id, coins: { gold: { rate: 1 } }, items: { ring: { rate: 2 } } },
  };
  const visit = { at: now, pickups: { coins: { gold: { gain: 100 } }, valuedItems: { ring: 3 } } };
  const rates = { gold: 100 };
  const market = history.privateMarket(catalog, rates, league);
  assert.equal(market.lootQuotes.referenceLeague, league.name);
  assert.equal(visitEstimate(visit, market.lootQuotes, market.date).value, 7);
  const old = visitEstimate(visit, market.lootQuotes, new Date(now - 86400000).toISOString());
  assert.equal(old.value, 1);
  assert.equal(old.unknown, 1);
  const other = history.privateMarket(catalog, rates, { ...league, id: 'other-sc-trade' });
  assert.equal(other.lootQuotes.referenceLeague, undefined);
  assert.equal(visitEstimate(visit, other.lootQuotes, other.date).unknown, 1);
});

test('Rift reports isolate namesakes and only wait for the selected history', () => {
  const session = (role, gameLeague) => ({ hero: { name: 'Echo', role }, gameLeague });
  const current = session('Mage', 'private-a');
  const previous = session('Mage', 'private-a');
  const legacy = session();
  const namesake = { ...session('Mage', 'public'), offset: 100, visitOffset: 10 };
  const state = { sessions: { current, previous, legacy } };
  const reports = () => history.riftReportSessions(state, current);
  assert.deepEqual(reports(), [current, previous, legacy]);
  Object.assign(state.sessions, { namesake, warrior: session('Warrior', 'private-a') });
  assert.deepEqual(reports(), [current, previous]);
  Object.assign(previous, { offset: 100, visitOffset: 10 });
  assert.equal(reports(), null);
  assert.equal(history.riftReportSessions(state, undefined), null);
});

test('a namesake in another league does not hide an unfinished classless session', () => {
  const current = { hero: { name: 'Echo', role: 'Mage' }, gameLeague: 'a' };
  const old = { hero: { name: 'Echo' }, gameLeague: 'a', visitOffset: 20, offset: 100 };
  const other = { hero: { name: 'Echo', role: 'Warrior' }, gameLeague: 'b' };
  const state = { sessions: { current, old, other } };
  assert.equal(history.riftReportSessions(state, current), null);
  old.visitOffset = 100;
  assert.deepEqual(history.riftReportSessions(state, current), [current, old]);
});

test('the same character in two public leagues keeps separate wallet history', async (t) => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'public-league-check-'));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const old = 'old-sc-trade';
  const next = 'new-sc-trade';
  const leagues = [
    { id: old, name: 'Old', trade: true, starts_at: '2000-01-01', ends_at: '2001-01-01' },
    { id: next, name: 'New', trade: true, starts_at: '2020-01-01', ends_at: '2099-01-01' },
  ];
  t.mock.method(globalThis, 'fetch', async () => ({ ok: true, json: async () => ({ leagues }) }));
  await fs.writeFile(
    path.join(dir, 'league-selection.json'),
    JSON.stringify({ selected: old, manual: true }),
  );
  const file = path.join(dir, 'BrokenOath.log');
  await fs.writeFile(file, 'x'.repeat(520) + '\n');

  const handlers = {};
  const start = () =>
    settings.loadLeagueSettings(
      { getPath: () => dir, relaunch() {}, quit() {} },
      { on() {}, handle: (name, fn) => (handlers[name] = fn) },
      () => history.logBoundary(file),
    );
  async function add(id, minute, gain) {
    const lines = [
      'AtlasAcct1: character bound in league ' + id,
      'COOP: my hero SameHero (Mage) loaded, record packed',
      'Pouch1: gold 0 -> ' + gain + ' (+' + gain + ')',
    ];
    await fs.appendFile(
      file,
      lines
        .map(
          (msg, i) =>
            '[2026.12.04-10.0' + minute + '.01:00' + i + ']LogBrokenOath: Display: ' + msg + '\n',
        )
        .join(''),
    );
  }
  assert.equal((await start()).id, old);
  await add(old, 1, 100);
  await handlers['league-select'](null, next);
  const current = await start();
  assert.equal(current.id, next);
  await add(next, 2, 900);

  for (const [id, gain] of [
    [old, 100],
    [next, 900],
  ]) {
    const state = { sessions: {} };
    for (const segment of history.segments(current.periods, id))
      while (await log.ingest(file, state, segment)) {
        // Drain the entire segment.
      }
    const [session] = Object.values(state.sessions);
    assert.equal(session.hero.name, 'SameHero');
    assert.equal(session.gameLeague, id);
    assert.equal(session.coins.gold.gain, gain);
  }
});

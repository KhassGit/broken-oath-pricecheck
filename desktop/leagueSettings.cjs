const fs = require('node:fs');
const path = require('node:path');
async function loadLeagueSettings(app, ipcMain, boundary) {
  const file = path.join(app.getPath('userData'), 'league-selection.json');
  let saved = {};
  try {
    saved = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    if (e.code !== 'ENOENT' && !(e instanceof SyntaxError)) throw e;
  }
  const fallback = [
    { id: 'am1-sc-trade', name: 'Alpha Online', trade: true, hardcore: false },
    { id: 'am1-hc-trade', name: 'Alpha Online', trade: true, hardcore: true },
  ];
  const cached = saved.leagues || [];
  let leagues = [...cached, ...fallback.filter((l) => !cached.some((c) => c.id === l.id))];
  try {
    const response = await fetch('https://api.playbrokenoath.com/v1/leagues.json', {
      signal: AbortSignal.timeout(4500),
    });
    if (response.ok) {
      const feed = await response.json();
      const rows = feed.leagues.filter((l) => /^[a-z0-9-]+$/.test(l.id));
      if (rows.some((league) => league.trade && !league.hardcore)) leagues = rows;
    }
  } catch {
    /* The last public listing also works offline. */
  }
  const codes = (saved.codes || []).filter((c) => /^[A-Z0-9]{6}$/.test(c));
  const options = leagues
    .filter((l) => l.trade)
    .map((l) => ({
      id: l.id,
      name: l.name + ' · ' + (l.hardcore ? 'HC Trade' : 'SC Trade'),
      trade: l.trade,
      start: l.starts_at,
      end: l.ends_at,
    }))
    .concat(
      codes.map((code) => ({ id: 'local:' + code, name: 'Private · ' + code, private: true })),
    );
  const now = Date.now();
  const active = leagues
    .filter(
      (l) =>
        l.trade && !l.hardcore && Date.parse(l.starts_at) <= now && now < Date.parse(l.ends_at),
    )
    .sort((a, b) => Date.parse(b.starts_at) - Date.parse(a.starts_at))[0];
  const softcore =
    options.find((l) => l.id === active?.id) || options.find((l) => l.id === 'am1-sc-trade');
  const previous = options.find((l) => l.id === saved.selected);
  const manual =
    !!previous &&
    (previous.private ||
      saved.manual === true ||
      (saved.manual === undefined &&
        leagues.some((l) => l.id === previous.id && l.hardcore && now < Date.parse(l.ends_at))));
  const current = (manual && previous) ||
    softcore ||
    options[0] || { id: 'offline', name: 'Offline', trade: false };
  const marketLeague = current.private ? softcore : current;
  const periods = saved.periods || [];
  const rates = saved.rates || {};
  const aliases = saved.aliases || {};
  if (current.private && !aliases[current.id])
    aliases[current.id] = require('node:crypto').randomUUID();
  if (periods.at(-1)?.id !== current.id)
    periods.push({ id: current.id, at: Date.now(), from: await boundary() });
  function save(selected, changes = {}) {
    fs.writeFileSync(
      file + '.tmp',
      JSON.stringify({ selected, manual, codes, leagues, periods, rates, aliases, ...changes }),
    );
    fs.renameSync(file + '.tmp', file);
  }
  save(current.id);
  ipcMain.on('league-state', (event) => {
    event.returnValue = { current, marketLeague, options, rates: rates[current.id] || {} };
  });
  ipcMain.handle('league-rates', (_, values) => {
    if (!current.private) throw Error('Private league required');
    const next = { updatedAt: new Date().toISOString() };
    for (const id of ['gold', 'gloomsilver']) {
      const n = values[id];
      if (n == null) continue;
      if (!Number.isFinite(n) || n <= 0 || !Number.isFinite(1 / n)) throw Error('Invalid rate');
      next[id] = n;
    }
    const previous = rates[current.id];
    rates[current.id] = next;
    try {
      save(current.id);
    } catch (e) {
      rates[current.id] = previous;
      throw e;
    }
  });
  ipcMain.handle('league-select', async (_, id, code) => {
    if (code !== undefined) {
      if (typeof code !== 'string' || !/^[A-Z0-9]{6}$/.test(code))
        throw Error('Invalid league code');
      id = 'local:' + code;
    } else if (!options.some((l) => l.id === id)) throw Error('Unknown league');
    if (id !== current.id) {
      const period = { id, at: Date.now(), from: await boundary() };
      save(id, {
        codes: code && !codes.includes(code) ? [...codes, code] : codes,
        periods: [...periods, period],
        manual: id !== softcore?.id,
      });
      app.relaunch();
      app.quit();
    }
  });
  return {
    ...current,
    marketLeague,
    periods,
    publicIds: leagues.map((l) => l.id),
    reportId: current.private ? 'private-' + aliases[current.id] : current.id,
    rates: () => rates[current.id] || {},
  };
}
module.exports = { loadLeagueSettings };

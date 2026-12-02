const fs = require('node:fs');
const path = require('node:path');
async function loadLeagueSettings(app, ipcMain) {
  const file = path.join(app.getPath('userData'), 'league-selection.json');
  let saved = {};
  try {
    saved = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    if (e.code !== 'ENOENT' && !(e instanceof SyntaxError)) throw e;
  }
  let leagues = saved.leagues || [
    { id: 'am1-sc-trade', name: 'Alpha Online', trade: true, hardcore: false },
  ];
  try {
    const response = await fetch('https://api.playbrokenoath.com/v1/leagues.json', {
      signal: AbortSignal.timeout(4500),
    });
    if (response.ok) {
      const feed = await response.json();
      const rows = feed.leagues.filter((l) => /^[a-z0-9-]+$/.test(l.id));
      if (rows.length) leagues = rows;
    }
  } catch {
    /* The last public listing also works offline. */
  }
  const codes = (saved.codes || []).filter((c) => /^[A-Z0-9]{6}$/.test(c));
  const options = leagues
    .map((l) => ({
      id: l.id,
      name: l.name + ' · ' + (l.hardcore ? 'HC' : 'SC') + ' ' + (l.trade ? 'Trade' : 'SSF'),
      trade: l.trade,
      start: l.starts_at,
    }))
    .concat(
      codes.map((code) => ({ id: 'local:' + code, name: 'Private · ' + code, private: true })),
    );
  const now = Date.now();
  const current =
    options.find((l) => l.id === saved.selected) ||
    options.find((l) =>
      leagues.some(
        (x) =>
          x.id === l.id &&
          x.trade &&
          !x.hardcore &&
          Date.parse(x.starts_at) <= now &&
          now < Date.parse(x.ends_at),
      ),
    ) ||
    options[0];
  function save(selected) {
    fs.writeFileSync(file + '.tmp', JSON.stringify({ selected, codes, leagues }));
    fs.renameSync(file + '.tmp', file);
  }
  save(saved.selected);
  ipcMain.on('league-state', (event) => {
    event.returnValue = { current, options };
  });
  ipcMain.handle('league-select', (_, id, code) => {
    if (code !== undefined) {
      if (typeof code !== 'string' || !/^[A-Z0-9]{6}$/.test(code))
        throw Error('Invalid league code');
      if (!codes.includes(code)) codes.push(code);
      id = 'local:' + code;
    } else if (!options.some((l) => l.id === id)) throw Error('Unknown league');
    if (id !== current.id) {
      save(id);
      app.relaunch();
      app.quit();
    }
  });
  return current;
}
module.exports = { loadLeagueSettings };

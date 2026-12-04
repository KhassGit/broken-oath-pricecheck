const fs = require('node:fs/promises');
const path = require('node:path');
const { createHash } = require('node:crypto');

async function logBoundary(log) {
  const dir = path.dirname(log);
  const names = await fs.readdir(dir).catch((e) => {
    if (e.code === 'ENOENT') return [];
    throw e;
  });
  const ends = {};
  for (const name of names.filter(
    (n) => n === path.basename(log) || /^BrokenOath-backup-[\d.-]+\.log$/i.test(n),
  )) {
    const file = await fs.open(path.join(dir, name), 'r').catch((e) => {
      if (e.code !== 'ENOENT') throw e;
    });
    if (!file) continue;
    try {
      const prefix = Buffer.alloc(512);
      if ((await file.read(prefix, 0, 512, 0)).bytesRead === 512)
        ends[createHash('sha256').update(prefix).digest('hex')] = (await file.stat()).size;
    } finally {
      await file.close();
    }
  }
  return ends;
}

function segments(periods, league) {
  return periods.flatMap((p, index) =>
    p.id === league ? [{ index, from: p.from, to: periods[index + 1]?.from }] : [],
  );
}

// Each tracker loads one league's own session file. A startup-only log may precede character selection.
function lastCharacterSession(state) {
  const current = state.sessions[state.current];
  if (current?.hero?.name) return current;
  if (!current || current.characterFolder || current.stashFile) return;
  let latest;
  for (const session of Object.values(state.sessions)) {
    if (!session.hero?.name || !session.end || session.end > (current.end ?? 0)) continue;
    if (current.gameLeague && session.gameLeague !== current.gameLeague) continue;
    if (!latest || session.end > latest.end) latest = session;
  }
  return latest;
}

function riftReportSessions(state, character) {
  const recorded = Object.values(state.sessions);
  const name = character?.hero?.name;
  if (!name && recorded.some((s) => s.hero?.name)) return null;
  const candidates = recorded.filter((s) => !name || s.hero?.name === name);
  const compatible = (a, b) => !a || !b || a === b;
  const sessions = candidates.filter((s) => {
    if (!name || s === character) return true;
    const league = character.gameLeague && s.gameLeague;
    const role = character.hero?.role && s.hero?.role;
    if (
      !compatible(s.gameLeague, character.gameLeague) ||
      !compatible(s.hero?.role, character.hero?.role)
    )
      return false;
    const ambiguous = (a, b, values) => (!a || !b) && new Set(values.filter(Boolean)).size > 1;
    return (
      !ambiguous(
        s.gameLeague,
        character.gameLeague,
        candidates.filter((c) => compatible(c.hero?.role, role)).map((c) => c.gameLeague),
      ) &&
      !ambiguous(
        s.hero?.role,
        character.hero?.role,
        candidates.filter((c) => compatible(c.gameLeague, league)).map((c) => c.hero?.role),
      )
    );
  });
  if (sessions.some((s) => s.visitOffset != null && s.visitOffset < s.offset)) return null;
  return sessions;
}

function privateMarket(catalog, rates, marketLeague) {
  const snapshot = catalog?.lootQuotes;
  const reference =
    marketLeague?.trade && snapshot?.league === marketLeague.id && !snapshot.offline;
  const coins = { ...(reference ? snapshot.coins : {}) };
  const exchange = { ...(reference ? catalog.exchange?.rivenstone : {}) };
  for (const [id, field] of [
    ['gold', 'goldAsk'],
    ['gloomsilver', 'buy'],
  ]) {
    if (rates[id] > 0) {
      coins[id] = { rate: 1 / rates[id], manual: true };
      exchange[field] = rates[id];
    }
  }
  return {
    ...catalog,
    date: reference ? catalog.date : rates.updatedAt,
    exchange: { ...(reference ? catalog.exchange : {}), rivenstone: exchange },
    lootQuotes: {
      ...(reference ? snapshot : { offline: true, manual: true, items: {} }),
      referenceLeague: reference ? marketLeague.name || marketLeague.id : undefined,
      coins,
    },
  };
}
module.exports = { logBoundary, segments, lastCharacterSession, riftReportSessions, privateMarket };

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

function privateMarket(catalog, rates) {
  const coins = {};
  for (const id of ['gold', 'gloomsilver']) if (rates[id] > 0) coins[id] = { rate: 1 / rates[id] };
  return {
    ...catalog,
    date: rates.updatedAt,
    exchange: { rivenstone: { goldAsk: rates.gold, buy: rates.gloomsilver } },
    lootQuotes: { offline: true, manual: true, coins, items: {} },
  };
}
module.exports = { logBoundary, segments, privateMarket };

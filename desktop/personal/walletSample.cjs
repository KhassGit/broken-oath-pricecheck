const fs = require('node:fs/promises');
const currencies = new Set(require('./currencies.json'));
const rules = [
  /Wallet\d+: save .*? - (wallet at bind \d+, earned \d+, spent \d+ -> want \d+, wallet \d+, hero \d+ \(AUDIT (?:OK|FAIL)\))/,
  /UXQ r\d+: (Dragonling grabs (?:(?<coin>[a-z0-9_]+):)?\d+ gold) - pickup_gold/,
  /UXQ r\d+: (gold \d+ walked over) at .*pickup_gold/,
  /Pouch\d+: ((?<coin>[a-z0-9_]+) \d+ -> \d+ \([+-]\d+\))/,
  /COOP: (my drop (?:4 \d+|8 (?<coin>[a-z0-9_]+):\d+) from the host)/,
  /CraftStep\d+: (RL \d+ gift (?<coin>[a-z0-9_]+) x\d+ \(have \d+ -> \d+\))/,
  /TelLevel\d+: (zone_enter L_[A-Za-z0-9_]+)/,
  /Telemetry: (zone_exit Rift)/,
];
async function walletSample(file) {
  const handle = await fs.open(file, 'r');
  try {
    const { size } = await handle.stat();
    const length = Math.min(size, 2 * 1024 * 1024);
    const buf = Buffer.alloc(length);
    const { bytesRead } = await handle.read(buf, 0, length, size - length);
    const rows = [];
    for (const line of buf.toString('utf8', 0, bytesRead).split('\n')) {
      const timestamp = /^\[([\d.]{10}-[\d.:]{12})\]/.exec(line);
      if (!timestamp || !line.includes('LogBrokenOath:')) continue;
      for (const rule of rules) {
        const match = rule.exec(line);
        if (match && (!match.groups?.coin || currencies.has(match.groups.coin))) {
          rows.push(timestamp[1] + ' ' + match[1]);
          break;
        }
      }
    }
    return rows.slice(-80);
  } finally {
    await handle.close();
  }
}
module.exports = { walletSample };

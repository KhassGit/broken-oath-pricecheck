function credit(farm, at, coin, amount) {
  (farm.coins[coin] ||= { gain: 0, spent: 0 }).gain += amount;
  const bucket = (farm.minutes[Math.floor(at / 60000)] ||= {});
  bucket[coin] = (bucket[coin] || 0) + amount;
}
function recordMap(farm, line, time) {
  const enter = /TelLevel\d+: zone_enter (\w+)/.exec(line);
  const zone = /Zone: SetZone '.+' \((rift|zone|town)\):/.exec(line);
  if (enter || zone || line.includes('Telemetry: zone_exit Rift reason')) {
    const at = time(line);
    if (at === null) return;
    if (enter?.[1] === 'L_Zone_Rift' || zone?.[1] === 'rift') {
      farm.open ??= at;
      farm.start ??= at;
    } else if (farm.open != null) {
      farm.duration += Math.max(0, at - farm.open);
      farm.end = at;
      farm.open = null;
      farm.recent = [];
      farm.coop = {};
    }
    return;
  }
  if (farm.open == null) return;
  // Equipment reveals and inventory tokens have no currency quantity or market quote.
  const item =
    /Reveal\d+: picked up ([a-z0-9_]+) Roll (\d+)%/.exec(line) ||
    /Dragonling grabs ([a-z][a-z0-9_.]+) gold - pickup_gold/.exec(line) ||
    /RedShards\d+: ([a-z0-9_]+) picked up, \d+ held/.exec(line);
  if (item) {
    const at = time(line);
    if (at !== null)
      farm.lastItem = { id: item[1], at, roll: item[2] ?? null, shard: line.includes('RedShards') };
    return;
  }
  const gift = /CraftStep\d+: RL \d+ gift ([a-z0-9_]+) x(\d+) \(have (\d+) -> (\d+)\)/.exec(line);
  if (gift) {
    const [, coin, amount, before, after] = gift;
    const at = time(line);
    if (
      at !== null &&
      !Object.hasOwn(Object.prototype, coin) &&
      +after - +before === +amount &&
      +amount > 0
    ) {
      credit(farm, at, coin, +amount);
    }
    return;
  }
  const offer = /COOP: my drop (?:4 (\d+)|8 ([a-z0-9_]+):(\d+)) from the host/.exec(line);
  if (offer) {
    const coin = offer[2] || 'gold';
    if (Object.hasOwn(Object.prototype, coin)) return;
    const round = (farm.coop ||= {});
    const entry = (round[coin] ||= { offered: 0, picked: 0 });
    entry.picked = Math.min(entry.picked, entry.offered);
    entry.offered += Number(offer[1] || offer[3]);
    return;
  }
  const wallet = /Pouch\d+: ([a-z0-9_]+) (\d+) -> (\d+) \(([+-]\d+)\)/.exec(line);
  if (wallet) {
    const [, coin, before, after, change] = wallet;
    const entry = farm.coop?.[coin];
    if (!entry || !Object.hasOwn(farm.coop, coin)) return;
    const delta = Number(change);
    const at = time(line);
    if (at === null || Number(after) - Number(before) !== delta || delta <= 0) return;
    if (delta > entry.offered) {
      // A mixed wallet update cannot establish which offers were collected.
      delete farm.coop[coin];
      return;
    }
    const alreadyCounted = Math.min(delta, entry.picked);
    if (delta > alreadyCounted) credit(farm, at, coin, delta - alreadyCounted);
    entry.offered -= delta;
    entry.picked -= alreadyCounted;
    if (entry.offered === 0) delete farm.coop[coin];
    return;
  }
  if (!line.includes('pickup_gold')) return;
  const grab = /UXQ r\d+: Dragonling grabs (?:(\w+):)?(\d+) gold - pickup_gold/.exec(line);
  const walk = /UXQ r\d+: gold (\d+) walked over at .*pickup_gold/.exec(line);
  if (!grab && !walk) return;
  const at = time(line),
    coin = grab?.[1] || 'gold',
    amount = Number(grab?.[2] || walk[1]);
  if (at === null || !amount || ['__proto__', 'constructor', 'prototype'].includes(coin)) return;
  if (coin === 'gold') {
    farm.recent = (farm.recent || []).filter((p) => at - p.at < 3000);
    const other = farm.recent.findIndex((p) => p.amount === amount && p.pet !== Boolean(grab));
    if (other >= 0) {
      farm.recent.splice(other, 1);
      return;
    }
    farm.recent.push({ at, amount, pet: Boolean(grab) });
  }
  const entry = farm.coop?.[coin];
  if (entry) entry.picked = Math.min(entry.offered, entry.picked + amount);
  credit(farm, at, coin, amount);
}
function newMap() {
  return { coins: {}, minutes: {}, duration: 0 };
}
module.exports = { recordMap, newMap, credit };

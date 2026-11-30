function recordMap(farm, line, time) {
  const enter = /TelLevel\d+: zone_enter (\w+)/.exec(line);
  if (enter || line.includes('Telemetry: zone_exit Rift reason')) {
    const at = time(line);
    if (at === null) return;
    if (enter?.[1] === 'L_Zone_Rift') {
      farm.open ??= at;
      farm.start ??= at;
    } else if (farm.open != null) {
      farm.duration += Math.max(0, at - farm.open);
      farm.end = at;
      farm.open = null;
      farm.recent = [];
    }
    return;
  }
  if (farm.open == null || !line.includes('pickup_gold')) return;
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
  (farm.coins[coin] ||= { gain: 0, spent: 0 }).gain += amount;
  const bucket = (farm.minutes[Math.floor(at / 60000)] ||= {});
  bucket[coin] = (bucket[coin] || 0) + amount;
}
function newMap() {
  return { coins: {}, minutes: {}, duration: 0 };
}
module.exports = { recordMap, newMap };

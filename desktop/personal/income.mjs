// Market rates are Gloomsilver per unit. A gold ask is gold per unit instead.
export function rivenRate(coin, book) {
  if (coin === 'rivenstone') return 1;
  if (!book) return null;
  const riven = book.rivenstone?.buy;
  if (coin === 'gold' && book.rivenstone?.goldAsk > 0) return 1 / book.rivenstone.goldAsk;
  if (coin !== 'gloomsilver' && book[coin]?.rivenAsk > 0 && !(riven > 0 && book[coin]?.rate > 0))
    return book[coin].rivenAsk;
  if (
    coin !== 'gloomsilver' &&
    book[coin]?.goldAsk > 0 &&
    book.rivenstone?.goldAsk > 0 &&
    !(riven > 0 && book[coin]?.rate > 0)
  )
    return book[coin].goldAsk / book.rivenstone.goldAsk;
  if (!(riven > 0)) return null;
  let silver = coin === 'gloomsilver' ? 1 : book[coin]?.rate;
  if (coin === 'gold' && !(silver > 0) && book.gloomsilver?.goldAsk > 0)
    silver = 1 / book.gloomsilver.goldAsk;
  return silver > 0 ? silver / riven : null;
}
export function hudFarms(sessions) {
  const reset = sessions.reduce(
    (latest, s) => Math.max(latest, s.hudFarm?.start ?? -Infinity),
    -Infinity,
  );
  return sessions.flatMap((s) => {
    const farm = s.hudFarm || s.farm;
    if (!Number.isFinite(farm?.start) || farm.start < reset) return [];
    return [farm];
  });
}
// Session timestamps store the game's local clock fields in a UTC-shaped number.
function logTimestampToInstant(timestamp) {
  const d = new Date(timestamp);
  return new Date(
    d.getUTCFullYear(),
    d.getUTCMonth(),
    d.getUTCDate(),
    d.getUTCHours(),
    d.getUTCMinutes(),
    d.getUTCSeconds(),
    d.getUTCMilliseconds(),
  ).getTime();
}
export function income(sessions, book, pickupCurrency = null) {
  sessions ??= [];
  const rateFor = (id) => (pickupCurrency ? Number(id === pickupCurrency) : rivenRate(id, book));
  let total = 0,
    priced = false,
    duration = 0;
  const missing = new Set(),
    byTime = new Map();
  const complete =
    sessions.length > 0 &&
    sessions.every((s) => s.complete && Number.isFinite(s.start) && Number.isFinite(s.end));
  for (const s of sessions) {
    for (const [id, coin] of Object.entries(s.coins ?? {})) {
      if (!coin?.gain || (pickupCurrency && id !== pickupCurrency)) continue;
      const rate = rateFor(id);
      if (rate === null) missing.add(id);
      else {
        total += coin.gain * rate;
        priced = true;
      }
    }
    if (!complete) continue;
    duration += s.duration ?? Math.max(0, s.end - s.start);
    byTime.set(s.start, byTime.get(s.start) || 0);
    for (const [minute, coins] of Object.entries(s.minutes || {})) {
      const at = Math.min(s.end, (Number(minute) + 1) * 60000);
      let value = byTime.get(at) || 0;
      for (const [id, gain] of Object.entries(coins)) value += gain * (rateFor(id) ?? 0);
      byTime.set(at, value);
    }
    byTime.set(s.end, byTime.get(s.end) || 0);
  }
  if (pickupCurrency && complete && sessions.every((s) => s.coins != null)) priced = true;
  let cumulative = 0;
  return {
    total: priced ? total : null,
    perHour: priced && duration > 0 ? (total * 3600000) / duration : null,
    missing: [...missing],
    points: priced
      ? [...byTime]
          .sort((a, b) => a[0] - b[0])
          .map(([t, v]) => [logTimestampToInstant(t) / 86400000, (cumulative += v)])
      : [],
  };
}

// The persisted minute keys encode the local game clock as UTC fields (log.cjs).
export function gameLogMinute(epochMinute) {
  return epochMinute - new Date(epochMinute * 60000).getTimezoneOffset();
}

// Logs aggregate pickups by minute. Each point covers its minute and the preceding 59 minutes.
export function recentIncome(sessions, book, currency, now = Date.now()) {
  const end = Math.floor(now / 60000);
  const values = Array(89).fill(0);
  const first = end - values.length + 1;
  const keys = values.map((_, i) => gameLogMinute(first + i));
  for (const session of sessions) {
    for (let i = 0; i < values.length; i++) {
      const bucket = session.minutes?.[keys[i]];
      if (!bucket) continue;
      if (currency) values[i] += bucket[currency] || 0;
      else
        for (const [id, gain] of Object.entries(bucket))
          values[i] += gain * (rivenRate(id, book) ?? 0);
    }
  }
  const points = [];
  for (let i = 59; i < values.length; i++) {
    const hourly = values.slice(i - 59, i + 1).reduce((sum, gain) => sum + gain, 0);
    points.push([(first + i) / 1440, hourly]);
  }
  return { points, perHour: points.at(-1)[1] };
}

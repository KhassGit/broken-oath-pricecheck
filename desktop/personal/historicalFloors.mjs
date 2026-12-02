export function historicalFloors(snapshots, now = Date.now()) {
  const days = new Map();
  for (const snapshot of Object.values(snapshots)) {
    const at = Date.parse(snapshot.time);
    if (!Number.isFinite(at) || at > now || now - at > 7 * 86400000) continue;
    const day = snapshot.time.slice(0, 10);
    if (!days.has(day) || at > Date.parse(days.get(day).time)) days.set(day, snapshot);
  }
  const observations = new Map();
  for (const snapshot of [...days.values()].sort(
    (a, b) => Date.parse(a.time) - Date.parse(b.time),
  )) {
    const daily = new Map();
    for (const [base, uid, rarity, , coin, , floor] of snapshot.rows || []) {
      const id =
        rarity === 'Unique' ? uid : rarity === 'Normal' && base.startsWith('rune_') ? base : null;
      if (!id || !(floor > 0)) continue;
      const price =
        coin === 'rivenstone'
          ? floor
          : coin === 'gloomsilver' && snapshot.exchange?.rivenstone > 0
            ? floor / snapshot.exchange.rivenstone
            : null;
      if (price > 0) daily.set(id, Math.min(daily.get(id) ?? Infinity, price));
    }
    for (const [id, value] of daily) {
      if (!observations.has(id)) observations.set(id, []);
      observations.get(id).push(value);
    }
  }
  const out = {};
  for (const [id, values] of observations) {
    if (values.length < 3) {
      out[id] = { last: values.at(-1), days: values.length };
      continue;
    }
    values.sort((a, b) => a - b);
    out[id] = {
      rate:
        (values[Math.floor((values.length - 1) / 2)] + values[Math.floor(values.length / 2)]) / 2,
      days: values.length,
    };
  }
  return out;
}

export function eligiblePool(mods, tag, level, side) {
  return mods
    .filter((m) => m.side === side && m.tags.includes(tag))
    .map((m) => ({
      ...m,
      tiers: m.tiers
        .map(([ilvl, weight, min, max], i) => ({ rank: i + 1, ilvl, weight, min, max }))
        .filter((t) => t.ilvl <= level && t.weight > 0),
    }))
    .filter((m) => m.tiers.length);
}
const total = (entries) => entries.reduce((sum, e) => sum + e.weight, 0);
export function tierChances(pool, target) {
  if (!target || !pool.length) return [];
  return target.tiers.map((t) => ({
    ...t,
    chance: ((target.weight / total(pool)) * t.weight) / total(target.tiers),
  }));
}
function pick(entries, rng) {
  let n = rng() * total(entries);
  for (const entry of entries) {
    n -= entry.weight;
    if (n < 0) return entry;
  }
  return entries.at(-1);
}
export function rollLine(pool, rng = Math.random) {
  if (!pool.length) return null;
  const mod = pick(pool, rng),
    tier = pick(mod.tiers, rng);
  const precision = Math.max(
    ...[tier.min, tier.max].map((v) => (String(v).split('.')[1] || '').length),
  );
  const scale = 10 ** precision,
    lo = Math.round(tier.min * scale),
    hi = Math.round(tier.max * scale);
  const value = (lo + Math.floor(rng() * (hi - lo + 1))) / scale;
  return { id: mod.id, rank: tier.rank, text: mod.name.replace(/\bX\b/, String(value)) };
}

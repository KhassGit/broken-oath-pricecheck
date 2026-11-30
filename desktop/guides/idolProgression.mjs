import { tierChances } from './idolSimulator.mjs';
export function nextPool(pools, lines, family = null) {
  const all = [...pools.Prefix, ...pools.Suffix];
  const existing = lines.map((line) => all.find((mod) => mod.id === line.id));
  if (existing.some((m) => !m)) return [];
  const groups = new Set(existing.map((m) => m.group));
  return all.filter(
    (m) =>
      !groups.has(m.group) &&
      existing.filter((e) => e.side === m.side).length < (family ? 1 : 3) &&
      (!family || m.families.includes(family)),
  );
}
export function nextOdds(pool) {
  return pool.map((mod) => ({ id: mod.id, name: mod.name, tiers: tierChances(pool, mod) }));
}

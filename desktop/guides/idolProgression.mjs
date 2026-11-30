import { rollLine, tierChances } from './idolSimulator.mjs';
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
export function advanceIdol(pools, lines, { family, extra = 1 }, rng = Math.random) {
  if (family && lines.length !== 1) return null;
  const result = [...lines],
    draws = [];
  const count = family ? 1 : Math.min(6 - lines.length, Math.max(1, extra));
  for (let i = 0; i < count; i++) {
    const pool = nextPool(pools, result, family);
    const line = rollLine(pool, rng);
    if (!line) return null;
    const mod = pool.find((m) => m.id === line.id);
    const probability = tierChances(pool, mod).find((t) => t.rank === line.rank).chance;
    draws.push({ line, probability });
    result.push(line);
  }
  return { lines: result, draws };
}

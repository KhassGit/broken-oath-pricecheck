import { rollLine, tierChances } from './idolSimulator.mjs';
import { nextPool } from './idolProgression.mjs';

export function rareLineCount(level, rng = Math.random) {
  const u = rng();
  return level < 10 ? 2 : level < 25 ? 3 : u < 0.45 ? 4 : u < 0.85 ? 5 : 6;
}
export function rollMagic(pools, rng = Math.random) {
  const n = rng() < 0.5 ? 1 : 2;
  const all = [...pools.Prefix, ...pools.Suffix];
  const first = rollLine(all, rng);
  if (!first) return [];
  const side = pools.Prefix.some((m) => m.id === first.id) ? 'Suffix' : 'Prefix';
  const second = n === 2 ? rollLine(pools[side], rng) : null;
  return [first, second].filter(Boolean);
}
export function infuseIdol(pools, lines, family, rng = Math.random) {
  if (lines.length !== 1 || !family) return null;
  const eligible = nextPool(pools, lines, family);
  if (!eligible.length) return null;
  for (let attempt = 0; attempt < 200; attempt++) {
    const line = rollMagic(pools, rng).find((l) => eligible.some((m) => m.id === l.id));
    if (!line) continue;
    const mod = eligible.find((m) => m.id === line.id);
    const probability = tierChances(eligible, mod).find((t) => t.rank === line.rank).chance;
    return { lines: [...lines, line], draws: [{ line, probability }] };
  }
  return null;
}
export function awaken(pools, original, level, rng = Math.random) {
  const total = rareLineCount(level, rng);
  const lines = [];
  for (let i = 0; i < total; i++) {
    const line = rollLine(nextPool(pools, lines), rng);
    if (!line) break;
    lines.push(line);
  }
  const catalogue = new Map([...pools.Prefix, ...pools.Suffix].map((m) => [m.id, m]));
  const reserved = new Set(original.map((l) => catalogue.get(l.id).group));
  const replaced = new Set();
  for (const old of original) {
    const mod = catalogue.get(old.id);
    let i = lines.findIndex((l, k) => !replaced.has(k) && catalogue.get(l.id).group === mod.group);
    if (i < 0)
      i = lines.findIndex(
        (l, k) =>
          !replaced.has(k) &&
          catalogue.get(l.id).side === mod.side &&
          !reserved.has(catalogue.get(l.id).group),
      );
    if (i >= 0) {
      lines[i] = old;
      replaced.add(i);
    }
  }
  return { lines, draws: lines.filter((_, i) => !replaced.has(i)).map((line) => ({ line })) };
}
export function simulateRoute(
  pools,
  level,
  first,
  rank,
  family,
  second,
  last,
  trials = 10000,
  rng = Math.random,
) {
  const matches = (l, id) => l.id === id;
  const stats = { trials, first: 0, second: 0, final: 0 };
  const initial = nextPool(pools, [{ id: first }], family);
  if (!initial.some((m) => m.id === second)) return stats;
  for (let i = 0; i < trials; i++) {
    const lines = rollMagic(pools, rng);
    if (lines.length !== 1 || !matches(lines[0], first) || (rank && lines[0].rank > rank)) continue;
    stats.first++;
    const infused = infuseIdol(pools, lines, family, rng)?.lines[1];
    if (!infused || !matches(infused, second)) continue;
    stats.second++;
    const rare = awaken(pools, [...lines, infused], level, rng).lines;
    if (
      rare.includes(lines[0]) &&
      rare.includes(infused) &&
      (!last || rare.some((l) => matches(l, last)))
    )
      stats.final++;
  }
  return stats;
}

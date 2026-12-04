import rules from './bossRewardsData.mjs';

export const coreEstimateCaveat = {
  en: 'Unverified estimate; does not account for Core Pressure.',
  ru: 'Непроверенная оценка; Core Pressure не учитывается.',
};

const sigilBoost = (slots) => 1 + slots * 0.25;
export const coreJackpotChance = (slots) => Math.min(1, rules.jackpot * sigilBoost(slots));

// Jackpot categories are mutually exclusive. Separate reward calls can both succeed.
export function coreRoll({ slots, rl, depth, land, level }) {
  const rows = new Map();
  function add(id, name, branch, probability) {
    const row = rows.get(id) || { id, name, parts: {}, chance: 0 };
    row.parts[branch] = (row.parts[branch] || 0) + probability;
    rows.set(id, row);
  }
  const boost = sigilBoost(slots);
  const jackpot = coreJackpotChance(slots);
  const total = Object.values(rules.weights).reduce((a, b) => a + b, 0);
  for (const [kind, list] of Object.entries(rules.pools)) {
    if (kind.startsWith('land:')) continue;
    const pool = list.filter((i) =>
      kind === 'primal' ? i[3] <= level : kind !== 'idol_unique' || i[3] <= Math.max(84, level),
    );
    const weight = (i) => (kind === 'dwarven_red' && rl < 150 && i[2] < 1 ? 0 : i[2]);
    const sum = pool.reduce((a, i) => a + weight(i), 0);
    for (const i of pool) {
      const share = weight(i) / sum;
      add(i[0], i[1], 'jackpot', ((jackpot * rules.weights[kind]) / total) * share);
      if (kind === 'primal' && level >= 61) add(i[0], i[1], 'primal', share * rules.corePrimal);
      if (kind === 'deep_forged')
        add(i[0], i[1], 'deep', share * Math.min(1, rules.deepForge * boost));
    }
  }
  const regional = Object.entries(rules.pools).filter(([k]) => k.startsWith('land:'));
  const all = regional.flatMap(([, items]) => items);
  const local = rules.pools['land:' + land] || all;
  for (const [id, name] of all)
    add(
      id,
      name,
      'land',
      local.some((i) => i[0] === id)
        ? Math.min(1, 0.15 * 0.5 * Math.max(1, depth / 100)) / local.length
        : 0,
    );
  for (const [id, name, min, den] of rules.coreChase)
    add(id, name, 'chase', rl >= min ? 1 / den : 0);
  for (const row of rows.values())
    row.chance = -Math.expm1(Object.values(row.parts).reduce((a, p) => a + Math.log1p(-p), 0));
  return [...rows.values()].sort((a, b) => b.chance - a.chance || a.id.localeCompare(b.id));
}

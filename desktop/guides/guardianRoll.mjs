import rules from './guardianRoll.json' with { type: 'json' };

// Ordinary Guardian signature branch, shipping build 1163eabe, RVAs
// 628d6e3 (level curve), 628d871 (rarity), 628d945 (Favour and cap),
// 6164160 (red rate), 628db5c (one attempt), 628df1a (half to signature).
export function guardianRoll(items, { hero, monster, itemLevel, rarity, sigilBonus, favour }) {
  const curve = rules.GuardianUniqueChance;
  const hi = curve.find((point) => point.ML >= monster) || curve.at(-1);
  const lo = curve[Math.max(0, curve.indexOf(hi) - 1)];
  const fraction = hi === lo ? 0 : Math.min(1, (monster - lo.ML) / (hi.ML - lo.ML));
  const base = lo.V + (hi.V - lo.V) * fraction;
  const scale = 1 + (Math.max(0, rarity) * rules.RarityUniqueShare + sigilBonus) / 100;
  const chance =
    itemLevel < rules.UniqueFromML ? 0 : Math.min(0.9, base * scale * (favour ? 3 : 1)) * 0.5 * 0.5;
  const weights = items.map((item) =>
    item.level >= hero - 12 && item.level <= Math.min(itemLevel, hero + 3) ? item.weight : 0,
  );
  const total = weights.reduce((sum, w) => sum + w, 0);
  return {
    chance: total ? chance : 0,
    items: items.map((item, i) => ({ ...item, chance: total ? (chance * weights[i]) / total : 0 })),
  };
}

import { damageAverage, isDamageRange } from './listingFilters.mjs';

export function scannedModifiers(data, current) {
  const previous = data.background ? new Map(current.map((mod) => [mod.label, mod])) : new Map();
  return Object.entries(data.mods).map(([label, ids]) => {
    const vals = (data.rolls[label] || []).map(Number),
      old = previous.get(label);
    const count = isDamageRange(label) ? 1 : Math.max(1, vals.length, /\bY\b/.test(label) ? 2 : 1);
    return {
      label,
      ids,
      vals,
      runeEffects: data.socketInfo?.effects?.[label.replace(/^X × /, '').toLowerCase()],
      origin:
        data.origins?.[label] ||
        (data.tiers?.[label]?.[0] === 'T0' && ids.some((id) => id.startsWith('riven95_'))
          ? 'Riven'
          : data.uid &&
              ids.some((id) => id.startsWith(data.uid + '/unique:')) &&
              !data.tiers?.[label]
            ? 'Unique'
            : ''),
      side: data.sides?.[label],
      tier: data.tiers?.[label],
      axes:
        old?.axes ||
        Array.from({ length: count }, (_, i) => ({
          value: isDamageRange(label) ? damageAverage(vals) : (vals[i] ?? 0),
          max: undefined,
          disabled: true,
        })),
    };
  });
}

export function priceByIdentity({ uid, base = '', rarity }) {
  return Boolean(uid) || (!['Rare', 'Magic'].includes(rarity) && /^(?:rune_|matpack_)/.test(base));
}

export function selectRareTierZero(rules, rarity) {
  if (rarity !== 'Rare') return;
  const tierZero = rules.filter((rule) => ['T0', '≈T0'].includes(rule.observedTier?.[0]));
  if (!tierZero.length) return;
  for (const rule of rules) {
    rule.disabled = !tierZero.includes(rule);
    if (!rule.disabled) {
      rule.tier = 0;
      rule.exactTier = true;
    }
  }
}

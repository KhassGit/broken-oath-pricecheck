// Patch 102, Steam 27148559: Items/affixes.json and stat_text.json give
// identities. UI/guide30.json (c30_cpp_ModsTip95q) gives the query operators.
const groups = [
  {
    label: 'Life',
    ids: ['life', 'life_large', 'life_large_evasion_ng', 'riven95_life', 'riven95_life_large'],
  },
  { label: 'Fire Resistance', ids: ['fire_res', 'riven95_fire_res'], tier: true },
  {
    label: 'Level of all Skill Gems',
    ids: [
      'skill_level',
      'skill_level_bow',
      'skill_level_2h',
      'riven95_skill_level',
      'riven95_skill_level_bow',
      'riven95_skill_level_2h',
    ],
  },
];
const nativeById = new Map(groups.flatMap((group) => group.ids.map((id) => [id, group])));
const has = (value) => value != null && value !== '';

function toNativeRule(rule) {
  if (
    !rule.ids?.length ||
    rule.extraAffixes != null ||
    rule.sumWeights ||
    rule.origin ||
    rule.implicit ||
    (rule.side && !['Prefix', 'Suffix', 'Other'].includes(rule.side)) ||
    rule.requiresDefence ||
    rule.slotIndex != null ||
    (rule.extraAxes || []).some((axis) => has(axis.min) || has(axis.max)) ||
    has(rule.max)
  )
    return '';
  const eligible = rule.ids.map((id) => nativeById.get(id));
  const native = eligible[0];
  if (!native || eligible.some((entry) => entry !== native)) return '';
  if (has(rule.tier)) {
    // Only the documented T1 form, never a different tier, range or combined syntax.
    return native.tier && rule.exactTier && Number(rule.tier) === 1 && !has(rule.min)
      ? native.label + ' T1'
      : '';
  }
  if (!has(rule.min)) return native.label;
  const min = Number(rule.min);
  return Number.isSafeInteger(min) && min > 0 ? native.label + ' ' + min + '+' : '';
}

function fullyRequired(group, size) {
  return (
    group.type === 'AND' ||
    (group.type === 'COUNT' &&
      has(group.min) &&
      Number(group.min) === size &&
      (!has(group.max) || Number(group.max) >= size))
  );
}

export function buildBoardQuery({ statGroups = [], conditions = [], sockets = '' }) {
  const terms = new Set();
  const unsupported = new Set(conditions);
  if (has(sockets)) {
    const n = Number(sockets);
    if (Number.isSafeInteger(n) && n > 0) terms.add('Sockets ' + n + '+');
    // The local socket filter is exact, whereas the native operator is a minimum.
    unsupported.add('Sockets = ' + sockets);
  }
  for (const group of statGroups) {
    if (group.disabled) continue;
    const active = group.rules.filter((rule) => !rule.disabled);
    if (!active.length) continue;
    if (!fullyRequired(group, active.length)) {
      unsupported.add(group.type + ': ' + active.map((rule) => rule.label).join(', '));
      continue;
    }
    for (const rule of active) {
      const term = toNativeRule(rule);
      // A known minimum is a safe broadening of a bounded scalar condition.
      // Keep the full exact rule in the review. Do not invent OR, NOT or MAX syntax.
      if (!term && has(rule.min) && has(rule.max) && !has(rule.tier)) {
        const lower = toNativeRule({ ...rule, max: '' });
        if (lower && Number(rule.max) >= Number(rule.min)) terms.add(lower);
      }
      if (term) terms.add(term);
      else {
        const bounds = [
          has(rule.min) && '≥ ' + rule.min,
          has(rule.max) && '≤ ' + rule.max,
          has(rule.tier) && 'T' + rule.tier,
        ]
          .filter(Boolean)
          .join(' ');
        unsupported.add([rule.label || rule.key, bounds].filter(Boolean).join(' '));
      }
    }
  }
  return { terms: [...terms], unsupported: [...unsupported] };
}

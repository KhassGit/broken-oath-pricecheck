function inRange(value, rule) {
  return (rule.min === '' || value >= rule.min) && (rule.max === '' || value <= rule.max);
}

export function matchesStatGroups(
  affixes,
  groups,
  ranks = {},
  defences = [],
  slots = null,
  origins = {},
  implicits = [],
) {
  return groups.every((group) => {
    if (group.disabled || !group.rules.some((rule) => !rule.disabled)) return true;
    let count = 0;
    let sum = 0;
    for (const rule of group.rules) {
      if (rule.disabled) continue;
      const present =
        !rule.requiresDefence || defences.includes(rule.requiresDefence)
          ? rule.ids.filter(
              (id) =>
                Object.hasOwn(affixes, id) &&
                (!rule.origin || origins[id.split('/').pop()]?.includes(rule.origin)),
            )
          : [];
      const slot = slots?.[rule.slotIndex];
      const rolls = rule.implicit
        ? implicits.includes(rule.implicit)
          ? [Number.parseFloat(rule.implicit) || 1]
          : []
        : rule.slotIndex != null
          ? Number.isInteger(slot)
            ? [slot]
            : []
          : present
              .filter(
                (id) =>
                  rule.tier == null ||
                  rule.tier === '' ||
                  id.startsWith('riven95_') ||
                  (Number.isInteger(ranks[id]) && ranks[id] <= rule.tier),
              )
              .map((id) => affixes[id][0]);
      if (group.type === 'WEIGHTED SUM') {
        const scores = rolls.filter(Number.isFinite).map((value) => value * rule.weight);
        if (scores.length) sum += Math.max(...scores);
        continue;
      }
      const matches = rolls.some((value) => inRange(value, rule));
      if (group.type === 'AND' && !matches) return false;
      if (group.type === 'NOT' && matches) return false;
      if (group.type === 'IF' && (present.length || rolls.length) && !matches) return false;
      if (matches) count++;
    }
    if (group.type === 'COUNT') return inRange(count, group);
    if (group.type === 'WEIGHTED SUM') return inRange(sum, group);
    return true;
  });
}

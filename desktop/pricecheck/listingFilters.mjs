import { matchesStatGroups } from '../statGroups.mjs';
export const ordinaryRarities = ['Normal', 'Magic', 'Rare'];
function matchesRarity(actual, filter) {
  return filter === 'Non-unique' ? ordinaryRarities.includes(actual) : !filter || filter === actual;
}
export function isDamageRange(label) {
  return /\bAdds X to Y .*Damage\b/i.test(label);
}
export function damageAverage(values) {
  return values.length >= 2 ? (Number(values[0]) + Number(values[1])) / 2 : undefined;
}
function filterRolls(mod, values) {
  const rolls =
    isDamageRange(mod.label) && mod.axes.length === 1 ? [damageAverage(values)] : values;
  return mod.axes.every(
    (axis, i) =>
      axis.disabled ||
      (rolls[i] != null &&
        (axis.value == null || rolls[i] >= axis.value) &&
        (axis.max == null || rolls[i] <= axis.max)),
  );
}
export function implicitKey(line) {
  return line
    .toLowerCase()
    .replace(/\s*[·•]\s*(adds|multiplies)\s*$/i, '')
    .replace(/^[\s•♦◆]+/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function filterListings(rows, options) {
  return rows.filter((row) => {
    const [base, uniqueId, rarity, affixes, , , level, , openSlots, , tiers] = row;
    if (options.implicitBases && !options.implicitBases.has(base)) return false;
    if (!options.eligibleBase(base)) return false;
    if (options.uniqueId) {
      if (uniqueId !== options.uniqueId) return false;
    } else {
      if (options.base && base !== options.base) return false;
      if (!matchesRarity(rarity, options.rarity)) return false;
    }
    if (options.minLevel !== '' && level < options.minLevel) return false;
    if (options.maxLevel !== '' && level > options.maxLevel) return false;
    return (
      matchesStatGroups(
        affixes,
        options.groups,
        tiers,
        options.baseFilters?.[base]?.[1],
        openSlots,
      ) &&
      options.modifiers.every((mod) =>
        mod.ids.some((id) => affixes[id] && filterRolls(mod, affixes[id])),
      )
    );
  });
}

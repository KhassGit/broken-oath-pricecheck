import { boardPhrase } from '../boardPhrase.mjs';
import { isDamageRange } from './listingFilters.mjs';
export function buildBoardQuery({
  mods,
  enabledImplicits,
  slotFilter,
  defenceFilter,
  sockets,
  levelMin,
  levelMax,
  currency,
  searchRarity,
  selected,
  statGroups,
}) {
  const terms = [];
  const availableLabels = mods.map((mod) => mod.label.toLowerCase());
  let partial = Boolean(
    (sockets != null && sockets !== '') ||
    enabledImplicits.length ||
    slotFilter ||
    defenceFilter ||
    levelMin ||
    levelMax ||
    currency ||
    ['Normal', 'Non-unique'].includes(searchRarity),
  );
  function term(label, min, max) {
    // A contiguous literal from the rendered stat survives substitution of X/Y.
    const parts = label
      .split(/\b[XY]\b|[,;]/)
      .map((s) => s.replace(/^[^a-z0-9]+|[^a-z0-9]+$/gi, '').trim())
      .filter((s) => /[a-z]{3}/i.test(s));
    let word = parts.sort((a, b) => b.length - a.length)[0]?.replace(/^to (?=.+ Resistance$)/i, '');
    const suggestion = boardPhrase(word, availableLabels);
    if (suggestion !== word) {
      word = suggestion;
      partial = true;
    }
    if (!word) {
      partial = true;
      return;
    }
    const hasMin = min != null && min !== '';
    const hasMax = max != null && max !== '';
    // MktRange112 uses "Life 40-60". Keep unsupported bounds in the overlay.
    const bounded =
      hasMin &&
      hasMax &&
      Number.isInteger(Number(min)) &&
      Number.isInteger(Number(max)) &&
      min >= 0 &&
      Number(max) >= Number(min);
    if ((hasMax && !bounded) || (hasMin && min < 0) || parts.length > 1) partial = true;
    if (bounded) terms.push(word + ' ' + min + '-' + max);
    else terms.push(!hasMin || min < 0 ? word : word + ' ' + min + '+');
  }
  for (const m of selected) {
    if (m.ids?.some((id) => id.startsWith('rune:'))) {
      partial = true;
      continue;
    }
    const axis = m.axes[0];
    if (isDamageRange(m.label) && m.axes.length === 1) {
      term(m.label, null, null);
      partial = true;
      continue;
    }
    term(m.label, axis.disabled ? null : axis.value, axis.disabled ? null : axis.max);
    if (m.axes.slice(1).some((a) => !a.disabled)) partial = true;
  }
  for (const g of statGroups) {
    if (g.disabled) continue;
    if (g.type === 'AND')
      for (const r of g.rules) {
        if (r.disabled) continue;
        if (
          !r.ids?.some((id) => id.startsWith('rune:')) &&
          r.extraAffixes == null &&
          !r.sumWeights &&
          !r.origin &&
          !r.implicit &&
          r.side !== 'Riven' &&
          !r.requiresDefence &&
          r.slotIndex == null
        )
          term(r.label, r.min, r.max);
        partial = true;
      }
    else if (g.rules.some((r) => !r.disabled)) partial = true;
  }
  return { terms, partial };
}

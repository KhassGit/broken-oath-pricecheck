import { quoteIsFresh } from './lootEstimate.mjs';
import sigilIcons from './sigilIcons.json';
import runCatalog from './runCatalog.json';
export function visitDuration(n, tr) {
  const seconds = Math.round(n);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds / 60) % 60;
  return [
    hours && hours + tr(' h', ' ч'),
    minutes && minutes + tr(' min', ' мин'),
    (seconds % 60 || (!minutes && !hours)) && (seconds % 60) + tr(' s', ' с'),
  ]
    .filter(Boolean)
    .join(' ');
}
export function sigilName(id) {
  const [base, tier, ...mods] = id.split('.');
  const name =
    Object.keys(sigilIcons).find((k) => sigilIcons[k] === base + '_1' || sigilIcons[k] === base) ||
    base;
  const effect = runCatalog.sigilEffects[base],
    danger = runCatalog.sigilDanger[mods[0]];
  const amount =
    effect?.[1] * runCatalog.tierMult[Number(tier) - 1] * runCatalog.dangerMult[danger - 1];
  return {
    name,
    tier,
    template: effect?.[0],
    amount: Number.isFinite(amount) && effect[0].includes('{0}') ? amount : null,
    downsides: mods.map((m) => runCatalog.downsides[m] || m),
    text: [
      name,
      tier,
      Number.isFinite(amount) && effect[0].replace('{0}', Number(amount.toFixed(2))),
      ...mods.map((m) => runCatalog.downsides[m] || m),
    ]
      .filter(Boolean)
      .join(' · '),
  };
}
export function visitEstimate(r, quotes, date) {
  const fresh =
    quoteIsFresh(date) && (!quotes?.leagueStart || r.at >= Date.parse(quotes.leagueStart));
  const lines = [];
  let value = 0,
    priced = 0,
    unknown = 0;
  for (const [kind, amounts] of [
    ['coins', r.pickups?.coins],
    ['items', r.pickups?.valuedItems],
  ]) {
    for (const [id, n] of Object.entries(amounts || {})) {
      const rate =
        kind === 'coins' && id === 'rivenstone' ? 1 : fresh ? quotes?.[kind]?.[id]?.rate : null;
      const quantity = kind === 'coins' ? n.gain : n;
      lines.push({ kind, id, quantity, value: rate > 0 ? rate * quantity : null });
      if (rate > 0) {
        priced++;
        value += rate * quantity;
      } else unknown++;
    }
  }
  return { value: priced ? value : null, unknown, lines };
}

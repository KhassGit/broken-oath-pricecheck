import art from './art.json';
import bundled from './localArt.json';
const local = new Set(bundled.items);
const catalog = new Set(bundled.catalog);
const currencies = [
  'gloomsilver',
  'rivenstone',
  'bog_amber',
  'cog',
  'core_ember',
  'deepstone',
  'ember',
  'forgeheart',
  'frost_iron',
  'gold',
  'heartwood',
  'oathcinder',
  'oathshard',
  'oathsteel',
  'rivet',
  'rune',
  'scar',
  'sunstone',
  'suture',
  'whetstone',
];
const coinNames = {
  gold: 'Gold',
  rune: 'Glyph Shard',
  core_ember: 'Core Ember',
  rivenstone: 'Rivenstone',
  gloomsilver: 'Gloomsilver',
  oathshard: 'Oathmark Shard',
  deepstone: 'Massadian Essence',
  whetstone: 'Ember Whetstone',
  rivet: 'Ember Rivet',
};
export function currencyList(observed) {
  return [...new Set([...currencies, ...observed])];
}
export function coinName(id) {
  return coinNames[id] || id.replaceAll('_', ' ').replace(/^./, (c) => c.toUpperCase());
}
export function coinIcon(id) {
  return currencies.includes(id) ? './currency/' + id + '.png' : '';
}

export function itemIcon(base = '', uid = '') {
  const unique = art.uniq[uid] || art.uniq[uid.replace(/_primal$/, '')];
  if (!unique && local.has(base)) return './items/' + base + '.webp';
  const id =
    unique ||
    art.base[base] ||
    art.rune[base.replace(/^rune_/, '')] ||
    art.sup[base.replace(/^support_/, '')];
  if (catalog.has(id)) return './market-art/' + id + '.webp';
  return id
    ? 'https://builder.lilshrimper.dev/ic/' + encodeURIComponent(id) + '.webp'
    : coinIcon(base.replace(/^matpack_/, ''));
}

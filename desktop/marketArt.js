import currencies from './personal/currencies.json';
import art from './art.json';
import bundled from './localArt.json';
import { gameArtSrc, officialItemArt, socketArtSources, socketItemArt } from './gameArtSrc.mjs';
import sockets from './guides/socketItems.json';
const local = new Set(bundled.items);
const catalog = new Set(bundled.catalog);
const socketImages = socketArtSources(sockets);

const coinNames = {
  cog: 'Clockwork Cog',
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
  base = String(base || '').toLowerCase();
  uid = String(uid || '').toLowerCase();
  const unique = art.uniq[uid] || art.uniq[uid.replace(/_primal$/, '')];
  if (catalog.has(unique)) return gameArtSrc('./market-art/' + unique + '.webp');
  if (local.has(base)) return officialItemArt(base, './items/' + base + '.webp');
  if (base === 'rupture_sigil') return officialItemArt(base, './tray.png');
  const id =
    art.base[base] ||
    art.rune[base.replace(/^rune_/, '')] ||
    art.sup[base.replace(/^support_/, '')];
  if (catalog.has(id)) return gameArtSrc('./market-art/' + id + '.webp');
  return (
    socketItemArt(base, socketImages) ||
    coinIcon(base.replace(/^matpack_/, '')) ||
    (id || unique ? './tray.png' : '')
  );
}

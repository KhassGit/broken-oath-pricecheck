const rivenTier = ({ riven_tier: tier }) => (Number.isInteger(tier) && tier > 0 ? tier : 0);

export function formatRuptureProgress(hero) {
  if (hero.rupture_level == null) return '—';
  const tier = rivenTier(hero);
  return tier ? `${hero.rupture_level} · T${tier}` : String(hero.rupture_level);
}

export function compareRuptureProgress(a, b, ascending) {
  if (a.rupture_level == null || b.rupture_level == null)
    return Number(a.rupture_level == null) - Number(b.rupture_level == null) || a.rank - b.rank;

  const diff = a.rupture_level - b.rupture_level || rivenTier(a) - rivenTier(b);
  return (ascending ? diff : -diff) || a.rank - b.rank;
}

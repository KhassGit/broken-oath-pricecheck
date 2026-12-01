export function buildFacets(hero) {
  if (!Array.isArray(hero.gear_keys)) return null;
  const valid = (id) =>
    typeof id === 'string' && id && !['hidden', 'none'].includes(id.toLowerCase());
  return {
    links:
      hero.skill_links ||
      (valid(hero.main_skill) ? { [hero.main_skill]: hero.main_supports || [] } : {}),
    skill: new Set(
      Object.keys(
        hero.skill_links || (valid(hero.main_skill) ? { [hero.main_skill]: true } : {}),
      ).filter(valid),
    ),
    support: new Set(
      (hero.skill_links ? Object.values(hero.skill_links).flat() : hero.main_supports || []).filter(
        valid,
      ),
    ),
    unique: new Set(hero.gear_keys.map(([, unique]) => unique).filter(valid)),
    item: new Set(
      hero.gear_keys.flatMap(([base, unique]) => [valid(unique) ? unique : base]).filter(valid),
    ),
  };
}
export function matchesPicks(facets, rules) {
  const supports = linkedSupports(facets, rules);
  return rules.every(
    ({ kind, id, exclude }) => (kind === 'support' ? supports : facets[kind]).has(id) !== exclude,
  );
}
export function linkedSupports(facets, rules) {
  const skills = rules.filter((r) => r.kind === 'skill' && !r.exclude);
  return skills.length ? new Set(skills.flatMap((r) => facets.links[r.id] || [])) : facets.support;
}
export function pickCounts(profiles, kind, rules = []) {
  const counts = new Map();
  for (const facets of profiles)
    for (const id of kind === 'support' ? linkedSupports(facets, rules) : facets[kind])
      if (kind !== 'skill' || matchesPicks(facets, [...rules, { kind, id, exclude: false }]))
        counts.set(id, (counts.get(id) || 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

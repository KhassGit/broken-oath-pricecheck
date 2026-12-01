import vowRules from './vowRules.json' with { type: 'json' };
export const uniqueOps = new Set([
  'Bind',
  'RerollUnique',
  'Red Reawakening',
  'Red Retempering',
  'The Perfect Echo',
  'Red Ascent',
  'Red Descent',
  'Red Turning',
  'Vowbinding: a Vow',
  'Vowbinding: the Mark',
  'Vowbinding: Release',
]);
export function uniqueTransition(item, recipe, base, mods, sel, rng, range, costs, check) {
  const op = recipe.category === 'forge' ? recipe.kind : recipe.recipe;
  const unique = sel.uniques.find((u) => u.id === item.unique);
  const bind = op === 'Bind';
  check(bind || (unique && item.rarity === 'Unique'), 'Choose a unique item');
  const setLines = (u, perfect = false) => {
    item.unique = u.id;
    item.base = u.base;
    item.rarity = 'Unique';
    item.values = u.lines.map((l) => [
      perfect ? l.hi : range(l.lo, l.hi, rng),
      perfect ? l.hi2 : range(l.lo2, l.hi2, rng),
    ]);
  };
  if (bind) {
    const u = sel.uniques.find((u) => u.id === sel.bind);
    check(
      item.rarity === 'Normal' && u && u.base === item.base,
      'Choose a normal base and matching unique',
    );
    if (recipe.id === 'forge_redforge') {
      check(item.level >= u.level, 'Item level is too low');
      const multiplier = 1.5 ** (Math.max(1, sel.forgeNumber) - 1);
      Object.assign(costs, {
        forgeheart: 1,
        gloomsilver: Math.round(20 * multiplier),
        oathsteel: Math.round(40 * multiplier),
        gold: Math.round(2000000 * multiplier),
      });
    } else {
      check(u.shards, 'No shard binding for this unique');
      costs[u.name + ' shards'] = u.shards;
    }
    item.rows = [];
    setLines(u, recipe.id === 'forge_rivenbind');
    return;
  }
  if (op === 'Vowbinding: Release') {
    const newest = Math.max(0, ...item.rows.map((r) => r.vow || 0));
    check(newest > 0, 'Requires a unique with a Vow');
    item.rows.splice(
      item.rows.findIndex((r) => r.vow === newest),
      1,
    );
    costs['Red rune'] = 1;
    return;
  }
  if (op === 'Vowbinding: a Vow') {
    const n = item.rows.filter((x) => x.vow).length;
    const eligible = sel.donors.filter(
      (r) =>
        mods.some((m) => m.id === r.id) &&
        !/oathsworn/i.test(r.group || '') &&
        !unique.lines.some((l) => JSON.stringify(l.key) === JSON.stringify(r.key)) &&
        !/afterimages|additional projectile|orbiting projectiles/i.test(r.label),
    );
    check(eligible.length, 'No eligible donor modifier');
    const best = eligible.filter((m) => m.tier === Math.min(...eligible.map((r) => r.tier)));
    check(best.length === 1, 'Unverified tie-break: use a donor with one best eligible line');
    const row = best[0],
      existing = item.rows.findIndex((r) => r.id === row.id);
    check(n < vowRules.Shares.length || existing >= 0, 'Vow limit reached');
    const vow = { ...row, vow: existing < 0 ? n + 1 : item.rows[existing].vow };
    if (existing < 0) item.rows.push(vow);
    else item.rows[existing] = vow;
    costs['Rare donor'] = 1;
    costs[n ? 'Red rune' : 'Rune V+'] = vowRules.Runes[Math.min(n, vowRules.Runes.length - 1)];
    return;
  }
  if (op === 'Vowbinding: the Mark') {
    const mark = sel.bases.find((b) => b.id === sel.mark);
    check(
      mark &&
        mark.tags.includes('CoreTouched') &&
        mark.kind === base.kind &&
        mark.slot === base.slot,
      'Select a compatible Core Touched base',
    );
    item.base = mark.id;
    costs[mark.name] = 1;
    costs['Rune V+'] = 1;
    return;
  }
  if (['RerollUnique', 'Red Reawakening', 'Red Retempering', 'The Perfect Echo'].includes(op)) {
    if (op !== 'The Perfect Echo')
      check(
        unique.lines.some((l) => l.lo !== l.hi || l.lo2 !== l.hi2),
        'Values are fixed',
      );
    const original = item.base;
    setLines(unique, op === 'The Perfect Echo');
    item.base = original;
    if (op === 'The Perfect Echo') costs[unique.name] = 1;
    if (op === 'Red Retempering') item.level = Math.max(item.level, Math.min(84, sel.ml));
    return;
  }
  const tier = (u) => (u.level >= 60 ? 4 : u.level >= 40 ? 3 : u.level >= 20 ? 2 : 1);
  const delta = op === 'Red Ascent' ? 1 : op === 'Red Descent' ? -1 : 0;
  const pool = sel.uniques.filter(
    (u) =>
      tier(u) === tier(unique) + delta &&
      u.id !== unique.id &&
      u.dropWeight > 0 &&
      (!['Idol', 'DwarvenRune'].includes(base.slot) ||
        sel.bases.find((b) => b.id === u.base)?.slot === base.slot),
  );
  check(pool.length, 'No eligible unique at the output tier');
  const total = pool.reduce((a, b) => a + b.dropWeight, 0);
  let pick = rng() * total;
  const u = pool.find((x) => (pick -= x.dropWeight) < 0) || pool.at(-1);
  item.rows = [];
  item.quality = 0;
  item.sockets = 0;
  setLines(u);
  if (delta >= 0) costs['Additional red of same tier'] = delta === 1 ? 2 : 1;
  if (delta <= 0) costs['Any rune'] = 1;
}

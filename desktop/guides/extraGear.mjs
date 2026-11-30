export const extraGearRecipes = [
  'Gear Fusing',
  'Base Ascension',
  'Retempering',
  "Runesmith's Base",
  "Runesmith's Count",
  'Idol Merging',
  'Idol Fusing',
  'Oathsworn',
  'Resist Turning',
  'Idol Resist Turning',
  'Idol Binding',
  'Regrading',
  'Regrading, Grade 90+',
  'Red Unmaking',
];
export function extraTransition({
  item,
  recipe,
  base,
  mods,
  selection,
  costs,
  requireThat: check,
  range,
  rng,
  rolled,
  pick,
  add,
  reroll,
}) {
  const name = recipe.recipe,
    rare = item.rarity === 'Rare',
    magic = item.rarity === 'Magic',
    gear = !['Idol', 'DwarvenRune'].includes(base.slot);
  switch (name) {
    case 'Gear Fusing':
      check(
        magic && gear,
        'Requires three magic items of this slot. Use the lowest-level base as the workpiece',
      );
      item.rarity = 'Rare';
      reroll();
      costs['Additional magic item of same slot'] = 2;
      break;
    case 'Retempering':
      check(
        rare && gear && Math.min(84, selection.ml) > item.level,
        'Requires rare gear below the monster level (cap 84)',
      );
      item.level = Math.min(84, selection.ml);
      reroll();
      break;
    case 'Base Ascension': {
      check(gear && item.rarity !== 'Unique', 'Requires non-unique gear');
      const valid = selection.bases
        .filter(
          (b) =>
            b.kind === base.kind &&
            b.slot === base.slot &&
            b.level > base.level &&
            ['Evasion', 'Armour', 'EnergyShield', 'CoreTouched'].every(
              (t) => b.tags.includes(t) === base.tags.includes(t),
            ),
        )
        .sort((a, b) => a.level - b.level);
      check(valid.length, 'No higher compatible base');
      item.base = valid[0].id;
      break;
    }
    case "Runesmith's Base":
    case "Runesmith's Count": {
      const cap = base.tags.includes('TwoHand')
        ? 6
        : base.slot === 'Chest'
          ? 6
          : base.slot === 'MainHand' || base.tags.some((t) => ['Helm', 'Shield'].includes(t))
            ? 3
            : 0;
      check(
        item.rarity === 'Normal' && cap && selection.ml >= 30,
        'Requires white socketable equipment and ML 30',
      );
      item.sockets = name.endsWith('Base') ? cap : 3;
      break;
    }
    case 'Idol Merging':
    case 'Idol Fusing': {
      const small = name === 'Idol Merging';
      check(
        magic && base.tags.includes(small ? 'Idol1' : 'Idol2') && item.rows.length,
        'Requires a magic idol of the input size with a first line',
      );
      const choices = selection.bases.filter((b) => b.tags.includes(small ? 'Idol3' : 'Idol4'));
      item.base = choices[Math.floor(rng() * choices.length)].id;
      const first = item.rows[0];
      item.rows = [rolled(first, first.tier)];
      add(selection.outputMods(item.base, item.level));
      costs['Additional same-size magic idol'] = 2;
      break;
    }
    case 'Oathsworn': {
      check(rare && gear, 'Requires rare equipment');
      item.rows = item.rows.filter((m) => !m.oathsworn);
      const pool = mods.filter(
        (m) =>
          !item.rows.some((x) => x.group === m.group) &&
          Object.keys(m.tiers).some((t) => Number(t) > 0),
      );
      check(pool.length, 'No eligible new affix kind');
      const m = pick(pool, (x) => x.weight, rng);
      const tier = Math.min(
        ...Object.keys(m.tiers)
          .map(Number)
          .filter((n) => n > 0),
      );
      item.rows.push({ ...rolled(m, tier), oathsworn: true });
      break;
    }
    case 'Idol Binding': {
      check((magic || rare) && base.slot === 'Idol', 'Requires a magic or rare idol');
      const limit = magic ? 1 : 3;
      const valid = selection.donors.filter(
        (d) =>
          !d.oathsworn &&
          !/afterimages|additional projectile|orbiting projectiles/i.test(d.label) &&
          !item.rows.some((x) => x.group === d.group) &&
          item.rows.filter((x) => x.side === d.side).length < limit,
      );
      check(valid.length, 'No transferable modifier');
      const best = valid.filter((x) => x.tier === Math.min(...valid.map((y) => y.tier)));
      check(best.length === 1, 'Unverified tie-break: select a donor with one best line');
      item.rows.push({ ...best[0] });
      Object.assign(costs, {
        gloomsilver: item.rows.length,
        gold: 5000 * item.level * item.rows.length,
        'Same-size donor idol': 1,
      });
      break;
    }
    case 'Resist Turning':
    case 'Idol Resist Turning': {
      check(
        (rare || magic) && (name === 'Idol Resist Turning' ? base.slot === 'Idol' : gear),
        'Wrong item type',
      );
      const line = item.rows.find((x) => x.id === selection.mod);
      check(line && /Resistance/.test(line.label), 'Select a single resistance modifier');
      const elements = ['Fire', 'Cold', 'Lightning', 'Poison'];
      const idx = elements.findIndex((e) => line.label.includes(e));
      check(idx >= 0, 'Requires a single elemental or poison resistance');
      const next = elements
        .slice(idx + 1)
        .concat(elements.slice(0, idx))
        .map((e) =>
          mods.find(
            (m) =>
              m.label === line.label.replace(elements[idx], e) &&
              m.tiers[line.tier] &&
              !item.rows.some((x) => x.group === m.group),
          ),
        )
        .filter(Boolean);
      const m =
        name === 'Idol Resist Turning'
          ? next[0]
          : next.find(
              (x) =>
                x.label.includes(selection.element) &&
                (selection.element !== 'Poison' || selection.rl >= 100),
            );
      check(m, 'Choose a missing compatible resistance');
      item.rows[item.rows.indexOf(line)] = {
        ...m,
        tier: line.tier,
        roll: line.roll,
        roll2: line.roll2,
      };
      break;
    }
    case 'Regrading':
    case 'Regrading, Grade 90+':
      check(
        gear &&
          item.rarity !== 'Unique' &&
          (name === 'Regrading' ? item.grade < 90 : item.grade >= 90),
        'Wrong base grade or rarity',
      );
      item.grade = range(1, 100, rng);
      break;
    case 'Red Unmaking':
      check(item.unique && item.rarity === 'Unique', 'Requires a unique');
      item.destroyed = true;
      item.products = Array.from(
        { length: 2 },
        () => selection.jewels[Math.floor(rng() * selection.jewels.length)].name,
      );
      break;
  }
}

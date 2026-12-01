import snapshot from './combatSnapshot.json';
const name = (id) => id.replaceAll('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase());
const record = (category, group, id, title, img, stats = {}, desc = '') => ({
  category,
  group,
  id: category + '-' + id,
  title,
  name: title,
  recipe: title,
  imageSrc: './' + img,
  stats,
  desc,
  tags: [],
  reference: true,
  gameBuild: snapshot.build,
  keys: id,
});
const defIcon = 'market-art/i_wpn_kite_shield.webp';
const resists = snapshot.guardian_resist.guardians;
const monsters = snapshot.monsters.monsters.map((m) => {
  const stats = Object.fromEntries(
    ['Life', 'DamageMin', 'DamageMax', 'Armour', 'XP', 'Role']
      .filter((k) => m[k] != null)
      .map((k) => [k, m[k]]),
  );
  for (const [element, value] of Object.entries(resists[m.Id] || {}))
    stats[element + ' resistance'] = value + '%';
  return {
    ...record(
      'bestiary',
      resists[m.Id] ? 'guardians' : 'monsters',
      m.Id,
      m.Name || name(m.Id),
      'mechanics/boss.webp',
      stats,
    ),
    attacks: m.Attacks || [],
    defenceLinks: true,
  };
});
const affixes = snapshot.monster_affixes.affixes
  .filter((m) => m.bEnabled !== false)
  .map((m) => {
    const stats = Object.fromEntries(
      Object.entries(m).filter(
        ([k, v]) =>
          !['Id', 'Name', 'Tint', 'bEnabled'].includes(k) && typeof v !== 'object' && v !== false,
      ),
    );
    return {
      ...record('bestiary', 'monsterMods', 'affix-' + m.Id, m.Name, 'mechanics/core.webp', stats),
      defenceLinks: true,
    };
  });
export const defences = snapshot.defence_layers.Layers.map((l) =>
  record(
    'bestiary',
    'defences',
    l.Id,
    name(l.Id),
    defIcon,
    {},
    [l.Where, l.Note].filter(Boolean).join(' · '),
  ),
);
const potions = snapshot.potions;
export const vessels = potions.Vessels;
export const combatEntries = [
  ...monsters,
  ...affixes,
  ...defences,
  ...potions.Types.map((p) => {
    const pool = potions.Mods.filter((m) => m.Roles.includes(p.Role));
    return {
      ...record(
        'flasks',
        p.Role,
        p.Id,
        p.Name,
        'wiki-events/flask-' + p.Role.toLowerCase() + '.webp',
        {},
        p.Text,
      ),
      pool,
      keys: [p.Role, p.Id, ...pool.map((m) => m.Name)].join(' '),
      role: p.Role,
      charges: potions.Charges[p.Role],
    };
  }),
];

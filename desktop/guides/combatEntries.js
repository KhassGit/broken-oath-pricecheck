import encounters from './encounters.json';
import snapshot from './combatSnapshot.json';
import { stackLimitTable } from './damageTypes.js';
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
    encounter: encounters[m.Id] || encounters[m.Id.replace(/^g_/, '')],
    monsterScaling: true,
    guardianScaling: Boolean(m.bGuardian || resists[m.Id]),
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
const layerCopy = {
  resistance: [
    'Resistance|Сопротивления',
    'Each element has its own resistance cap. Rupture penalties apply at your current level.|У каждого элемента свой предел сопротивления. Штраф Разлома зависит от его уровня.',
  ],
  armour: [
    'Armour|Броня',
    'Estimates how much damage armour absorbs from a typical hit.|Оценка показывает, сколько урона типичного удара поглотит броня.',
  ],
  evasion_block: [
    'Evasion and block|Уклонение и блок',
    'Evasion can avoid a hit. Block mitigation depends on block chance and the damage reduction on block.|Уклонение позволяет избежать удара. Вклад блока зависит от шанса блока и доли поглощаемого урона.',
  ],
  damage_taken_lines: [
    'Damage taken|Получаемый урон',
    'Modifiers from equipment, passives, charges and active flasks scale the remaining damage separately for each element.|Модификаторы экипировки, пассивных умений, зарядов и активных фласок меняют оставшийся урон отдельно для каждого элемента.',
  ],
  fortify: [
    'Fortify|Укрепление',
    'The estimate assumes maximum Fortify stacks and includes your bonuses to stack limit and effect.|Расчёт предполагает максимум зарядов укрепления и учитывает бонусы к их пределу и эффекту.',
  ],
  woe_of_faltering: [
    'Woe of Faltering|Горе ослабления',
    'An affected enemy deals less damage. The reduction scales with curse effect and lasts only while the curse is active. The defence estimate lists it separately and excludes it from the total.|Проклятый враг наносит меньше урона. Снижение зависит от силы проклятия и действует, пока оно наложено. В расчёте защиты этот условный эффект показан отдельно от итога.',
  ],
};
export const defences = snapshot.defence_layers.Layers.map((layer) => {
  const [title, description] = layerCopy[layer.Id] || [name(layer.Id), layer.Note];
  return {
    ...record('bestiary', 'defences', layer.Id, title, defIcon, {}, description),
    source: layer,
    ...(layer.Id === 'fortify'
      ? { damageTables: [stackLimitTable('fortify')].filter(Boolean) }
      : {}),
  };
});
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

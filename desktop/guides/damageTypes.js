import gear from './cubeItems.json';
import index from './gameIndex.json';
import sockets from './socketItems.json';
import passives from './passiveStatSources.json';
import { formatUniqueMod, hasDisplayableUniqueMod, uniqueItemTitle } from './formatUniqueMod.mjs';

const types = [
  [
    'Physical',
    'Физический',
    'Bleed(?:ing)?',
    'Rend lets physical hits apply Bleeding. Its slams and critical hits can deal part of the remaining bleed immediately.|С Rend физическое попадание может вызвать кровотечение. Удар Slam или критическое попадание с этим саппортом наносит часть будущего урона кровотечения сразу.',
  ],
  [
    'Fire',
    'Огонь',
    'Ignit(?:e|es|ed|ing)',
    'Ignite deals damage over time. Check the skill: Pyre of Faith deals sustained fire damage around you but explicitly cannot Ignite.|Поджог наносит урон со временем. Важно, каким умением вы бьёте: Pyre of Faith постоянно обжигает врагов вокруг героя, но само умение не накладывает поджог.',
  ],
  [
    'Cold',
    'Холод',
    'Chill(?:ed)?|Freez(?:e|es|ing)|Frozen|Brittle',
    'Frost Nova chills nearby enemies. Filling a boss freeze bar opens a Brittle window that Frostbreak can exploit.|Frost Nova охлаждает ближайших врагов. Когда шкала заморозки босса заполнится, наступает окно Brittle: с Frostbreak попадания в это время наносят больше урона.',
  ],
  [
    'Lightning',
    'Молния',
    'Shock(?:ed|ing)?',
    'Added Lightning adds lightning damage and a chance to Shock. Chain Lightning can jump between enemies; its jumps are a property of that skill.|Added Lightning добавляет урон молнией и шанс наложить шок. Chain Lightning перескакивает между врагами благодаря свойству самого умения.',
  ],
  [
    'Poison',
    'Яд',
    'Poisons?|Poisoned',
    'Herald of Rot adds poison damage to hits. Deep Wounds improves damage over time from Poison while leaving hit damage unchanged.|Herald of Rot добавляет урон ядом к попаданиям. Deep Wounds усиливает периодический урон от отравления, а величина самого попадания остаётся прежней.',
  ],
  [
    'Chaos',
    'Хаос',
    'Entropy|Entropic',
    'The Chaos support turns part of a hit into Entropy, which bypasses armour and elemental resistance. Entropic Focus increases the damage of its implosion.|Саппорт Chaos превращает часть попадания в Entropy: этот урон обходит броню и сопротивления стихиям. Entropic Focus усиливает урон схлопывания Entropy.',
  ],
];
const elemental = new Set(['Fire', 'Cold', 'Lightning']);
export const damageTypes = types.map(([type, ru, status, description]) => {
  // The game also uses "fire" as a verb for shooting and triggering skills.
  const typeTerm = type === 'Fire' ? 'Fire(?!\\s+(?:\\d|a\\s+volley|at\\s+most))' : type;
  const term = new RegExp(
    '\\b(?:' + [typeTerm, status, ...(elemental.has(type) ? ['Elemental'] : [])].join('|') + ')\\b',
    'i',
  );
  const tables = [];
  function table(title, headers, rows, group) {
    if (rows.length)
      tables.push({
        title,
        headers,
        rows: rows.map((r) => r.cells),
        targets: new Map(rows.map((r) => [r.cells, r.id])),
        group,
      });
  }
  const modifier = ['Item|Предмет', 'Related modifier|Связанное свойство'];
  const bases = new Map(gear.bases.map((b) => [b.id, b]));
  function equipment(items, unique) {
    return items.flatMap((item) => {
      const lines = [
        ...(unique ? bases.get(item.base)?.implicit || [] : item.implicit || []),
        ...(unique ? item.lines.filter(hasDisplayableUniqueMod).map(formatUniqueMod) : []),
      ].filter((line) => term.test(line));
      return lines.length
        ? [
            {
              id: (unique ? 'unique-' : '') + item.id,
              cells: [unique ? uniqueItemTitle(item) : item.name, [...new Set(lines)].join(' · ')],
            },
          ]
        : [];
    });
  }
  table('Item bases|Базы предметов', modifier, equipment(gear.bases, false), 'bases');
  table('Unique items|Уникальные предметы', modifier, equipment(gear.uniques, true), 'uniqueItems');
  table(
    'Runes and jewels|Руны и самоцветы',
    modifier,
    sockets.flatMap((item) => {
      const effects = item.rows.filter(
        ([slot, text]) => /^(Weapon|Armour)\|/.test(slot) && term.test(text),
      );
      return effects.length
        ? [
            {
              id: item.id,
              cells: [
                item.title,
                effects.map(([slot, text]) => slot.split('|')[0] + ' · ' + text).join(' · '),
              ],
            },
          ]
        : [];
    }),
    'materials',
  );
  for (const [group, entries, title] of [
    ['active', index.gems, 'Skill gems|Камни умений'],
    ['support', index.supports, 'Support gems|Камни поддержки'],
  ]) {
    table(
      title,
      ['Gem|Камень', 'Game description|Описание в игре'],
      entries
        .filter(
          (g) =>
            g.tags.some((t) => term.test(t)) ||
            term.test(g.desc) ||
            (type !== 'Physical' && g.stats.DamageType === type) ||
            (type === 'Physical' && g.stats.DamageType === type && g.stats.Effectiveness > 0),
        )
        .map((g) => ({ id: g.id, cells: [g.name, g.desc] })),
      group,
    );
  }
  const nodes = Object.entries(passives).flatMap(([stat, rows]) =>
    rows
      .filter(
        ([, , , tags]) =>
          term.test(tags.join(' ')) ||
          term.test(stat.replace(/([a-z])([A-Z])/g, '$1 $2').replaceAll('_', ' ')),
      )
      .map(([name, region, mode, tags, value]) => ({
        cells: [name, region, [stat, mode, ...tags].join(' · '), String(value)],
      })),
  );
  table(
    'Passive tree|Пассивки дерева',
    ['Passive|Пассивка', 'Region|Ветка', 'Modifier|Свойство', 'Per node|За узел'],
    nodes,
    'passives',
  );
  return {
    id: 'damage-' + type.toLowerCase(),
    category: 'damageTypes',
    group: 'combatStats',
    title: type + ' damage|Урон: ' + ru,
    recipe: type + ' damage',
    keys: type + ' ' + ru + ' ' + status,
    imageSrc: './currency/oathshard.png',
    headings: ['Mechanics and status effects|Механика и состояния'],
    paragraphs: [description],
    damageTables: tables,
  };
});

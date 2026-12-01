import sockets from './socketItems.json';
import cubeItems from './cubeItems.json';
import uniqueDrops from '../uniqueDrops.json';
import codex from './codex.json';
import { combatEntries } from './combatEntries';
import { gameEntries } from './gameIndex';
import mapActivities from './mapActivities.json';
import wikiRecords from './wikiRecords.json';
import { lootGuides } from './lootGuides.js';
import idols from './idols.json';
import equipment from './equipment.json';
import uniques from './uniques.json';
import materials from './materials.json';
import records from './cubeReference.json';
import { forgeGuides, currencyGuides } from './forgeGuides.js';
export const cubeLabs = [...idols, ...equipment, ...uniques, ...materials];
import { gearOps, cubeOps } from './craftSession.mjs';
export const forgeLabIds = [
  'forge_rivenstone',
  'forge_quality81_whet',
  'forge_quality81_rivet',
  'forge_socket',
];
export const forgeLabs = forgeGuides.filter((g) => gearOps.has(g.kind));
export const cubeRecords = records.map((r) => {
  const lab = cubeLabs.find((g) => g.recipe === r.recipe);
  return {
    ...r,
    category: 'cube',
    group: 'operations',
    title: lab?.title || r.recipe,
    icon: lab?.icon || 'i_rune_gebo_r64',
    keys: r.family + ' ' + r.keeps + ' ' + r.uses,
    lab,
  };
});
export const database = [
  ...codex.map((e) => ({
    ...e,
    category: 'codex',
    group: 'glossary',
    recipe: e.title.split('|')[0],
    keys: (e.aliases || []).join(' '),
  })),
  {
    id: 'forge-t0-riven',
    category: 'codex',
    group: 'glossary',
    recipe: 'T0 at the Forge',
    title: 'T0 at the Forge: Riven affixes and gem levels|T0 в кузнице: Riven-моды и уровни гемов',
    imageSrc: currencyGuides.find((m) => m.id === 'rivenstone').imageSrc,
    keys: 'upgrade tier mastery rivenstone skill level gems drop т0 т1 гемы ривенстоун дроп кузница',
    headings: [
      'At the Forge|В кузнице',
      'Several T0 lines on one item|Несколько T0 на одном предмете',
      'Why the Forge refuses a line|Почему кузница отказывает',
      'On dropped gear|На выпавшей экипировке',
      'Game data|Источники в данных игры',
    ],
    paragraphs: [
      'Upgrade tier stops at T1. For a line with a Riven variant, open Forge → Mastery → Rivenstone and select the T1 line. The Forge shows the Rivenstone cost for the selected line.|Обычный рецепт Upgrade tier заканчивается на T1. Если у строки есть Riven-вариант, откройте Forge → Mastery → Rivenstone и выберите строку T1. Кузница показывает стоимость в Rivenstone для выбранной строки.',
      'Start with dropped affixes that have Riven variants. Bring an eligible line to T1, select it for Rivenstone, then repeat for each other eligible line. Existing T0 lines can coexist. For example, the Oath Call staff on the market had five Riven affixes and one ordinary gem-level prefix. A listing shows the result, not its crafting history.|Начните с базы с выпавшими аффиксами, у которых есть Riven-варианты. Доведите подходящую строку до T1, выберите её для Rivenstone и повторите для остальных подходящих строк. На посохе Oath Call с рынка одновременно было пять Riven-модов и один обычный префикс уровня гемов. История крафта в лоте не указана.',
      'Rivenstone requires a naturally occurring T1 line. Crafted, Oathsworn and Scarred lines are ineligible. Check the selected line itself. A crafted suffix elsewhere does not make the gem prefix crafted. Upgrade tier stops at T1 even for eligible affixes. Gem levels can cost more Rivenstones than ordinary lines.|Для Rivenstone нужна выпавшая строка T1 с Riven-вариантом. Строки с метками Crafted, Oathsworn или Scarred не подходят. Проверяйте метку у самого префикса: крафтовый суффикс в другом месте предмета не делает префикс гемов крафтовым. Обычный Upgrade tier останавливается на T1 даже у подходящего мода. Повышение уровней гемов может стоить несколько Rivenstone.',
      'Eligible T1 lines can also become T0 on item level 84+ gear dropped at Rupture Level 120 or higher. Check the exact affix family. A Riven version of one modifier does not imply that every modifier on that item has one.|На экипировке уровня предмета 84+, выпавшей при Rupture Level 120 и выше, подходящая строка T1 также может стать T0. Доступность определяется конкретным модификатором. Например, у силы эффекта проклятий и уровня всех гемов есть собственные Riven-варианты.',
      'Gameplay/forge.json (forge_rivenstone) defines the recipe. T1 values come from Items/affixes.json. T0 values below are actual rolls observed on market items, including +4 on the Dusk Song staff.|Рецепт задан в Gameplay/forge.json (forge_rivenstone). Значения T1 взяты из Items/affixes.json. Для T0 указаны реальные значения на предметах с рынка, включая +4 на посохе Dusk Song.',
    ],
    headers: ['Level of all Skill Gems|Уровень всех гемов', 'T1', 'T0 (Riven)'],
    rows: [
      ['Standard prefix|Обычный префикс', '+2', '+3'],
      ['Bow prefix|Префикс лука', '+2', '+3'],
      ['Staff prefix|Префикс посоха', '+3', '+4'],
    ],
  },
  ...currencyGuides,
  ...forgeGuides,
  ...cubeRecords,
  ...lootGuides,
  ...wikiRecords,
  ...mapActivities,
  ...[
    ...sockets,
    ...cubeItems.uniques
      .filter((u) => u.base === 'dwarven_rune')
      .map((u) => ({
        id: u.id,
        title: u.name,
        group: 'dwarfRunes',
        imageSrc: './market-art/p_u_' + u.id + '.webp',
        rows: [
          ['Level|Уровень', String(u.level)],
          ...u.lines.map((m) => [
            m.label,
            [m.lo, m.hi].filter((v, i, a) => i === 0 || v !== a[0]).join('–'),
          ]),
        ],
      })),
  ].map((s) => ({
    ...s,
    category: 'materials',
    recipe: s.title,
    paragraphs: [],
    headers: ['Property|Свойство', 'Value|Значение'],
    keys: s.id,
  })),
  ...gameEntries,
  ...combatEntries,
];
const norm = (text) => text.trim().toLowerCase().replace(/^the /, '');
// Pinnacle fights reuse these Guardians' kits (Rifts/pinnacle91.json).
const encounterTitles = {
  'riven lord': 'Your Oath: the Riven Lords',
  'riven guardian': 'Riven maps: modifiers',
  'any pinnacle boss': 'The Pinnacle',
  'void archon, eater of oaths': 'The Void Archon',
  'ash tyrant of massad': 'The Demon Warlord',
  'ash tyrant': 'The Demon Warlord',
  'blood regent of kabar': 'The Vampire Lord',
  'blood regent': 'The Vampire Lord',
  'jarl hrafn, the last oathkeeper': 'Jarl Hrafn',
  'last jarl': 'Jarl Hrafn',
  'core guardian': 'The Core',
  'core lord': 'The Core',
  'clean wound closure': 'The Wound',
};
const sourceNotes = {
  'Sigil of the Unmade':
    'The Guardian guarantees a chaos red and can drop Heart of Entropy. Dying breaks the promise.|Страж гарантированно роняет красный предмет хаоса и может дать Heart of Entropy. При смерти обещанная награда теряется.',
  'Sigil of the Forge Below':
    'A Deep Forge opens beneath the Guardian arena. The hoard rolls a Deep-Forged red at four times the Core odds.|Под ареной стража открывается глубинная кузница. Шанс получить Deep-Forged предмет из сокровищницы вчетверо выше, чем в Ядре.',
  'The Oathfield':
    'A Rupture biome of open golden fields, graves and ruined arches.|Биом Разлома с золотыми полями, могилами и разрушенными арками.',
  'The Sand Matriarch':
    'The Guardian associated with the Lost City of the Desolated Plains.|Страж, связанный с Затерянным городом в Desolated Plains.',
};
const entries = [...database];
const pools = new Map();
export const dropSourcePages = new Map();
export const dropPools = new Map();
const dropVariants = new Map();
const itemsById = new Map(cubeItems.uniques.map((u) => [u.id, u]));
for (const [id, drop] of Object.entries(uniqueDrops)) {
  const sources = [...drop.sources];
  if (drop.favoured?.zone)
    sources.push(drop.favoured.zone + ' · ×' + drop.favoured.weightMultiplier);
  for (const source of sources) {
    const name = source.split(' · ')[0];
    if (!pools.has(name)) pools.set(name, []);
    const title = itemsById.get(id)?.name || id;
    const variantKey = JSON.stringify([title, source]);
    if (!dropVariants.has(variantKey)) {
      dropVariants.set(variantKey, new Set());
      pools.get(name).push([title, source]);
    }
    dropVariants.get(variantKey).add(id);
  }
}
for (const [name, rows] of pools) {
  const key = norm(name);
  const variants = Object.fromEntries(
    rows.map((row) => [JSON.stringify(row), [...dropVariants.get(JSON.stringify(row))]]),
  );
  let encounter = entries.find((g) =>
    g.title.split('|').some((t) => norm(t) === norm(encounterTitles[key] || name)),
  );
  if (!encounter && sourceNotes[name]) {
    encounter = {
      id: 'encounter-' + key,
      category: 'loot',
      group: 'sources',
      title: name,
      recipe: name,
      paragraphs: [sourceNotes[name]],
      headings: ['Encounter|Встреча'],
      headers: ['Item|Предмет', 'Source|Источник'],
      rows: [],
      imageSrc: './mechanics/' + (name.startsWith('Sigil') ? 'core' : 'world') + '.webp',
    };
    database.push(encounter);
  }
  if (!encounter) {
    const guardians = combatEntries
      .filter((g) => g.encounter?.guardian?.includes(name))
      .map((g) => g.name);
    encounter = {
      id: 'zone-' + key,
      category: 'loot',
      group: 'sources',
      title: name,
      recipe: name,
      imageSrc: './mechanics/world.webp',
      headings: [
        'Favoured drops|Предпочтительная добыча',
        ...(guardians.length ? ['Possible Guardians|Возможные стражи'] : []),
      ],
      paragraphs: [
        'In this biome the listed items receive a higher drop weight. The multiplier applies to their weight in the drop pool.|В этом биоме у перечисленных предметов повышен вес выпадения. Множитель применяется к весу предмета в пуле добычи.',
        ...(guardians.length ? [guardians.join(', ')] : []),
      ],
      headers: ['Item|Предмет', 'Drop weight|Вес выпадения'],
      rows,
    };
    database.push(encounter);
  }
  const pool = {
    id: 'drop-source-' + name.toLowerCase(),
    category: 'loot',
    group: 'sources',
    title: name,
    recipe: name,
    paragraphs: [],
    headers: ['Item|Предмет', 'Source|Источник'],
    rows,
    imageSrc: encounter.imageSrc || './mechanics/boss.webp',
    variants,
    encounterGuide: encounter.id,
  };
  if (encounter.rows === rows) encounter.variants = variants;
  database.push(pool);
  dropPools.set(name, pool);
  dropSourcePages.set(name, encounter);
}
export const worldDropPage = wikiRecords.find((g) => g.id === 'world');
export function recordFor(entry) {
  return (
    database.find(
      (g) => g === entry || (g.category === entry.category && g.id === entry.id && g.id),
    ) || cubeRecords.find((g) => g.recipe === entry.recipe)
  );
}
export function currenciesFor(entry) {
  const words = [entry.ingredients, entry.outcome, entry.uses].join(' ').toLowerCase();
  return currencyGuides.filter(
    (c) =>
      entry.costs?.some(([id]) => id === c.id) ||
      new RegExp('\\b' + c.title.toLowerCase() + 's?\\b').test(words),
  );
}

const cubeCosts = {
  'Base Ascension': { 'Rune III+': 1, 'Cut+ jewel': 2 },
  Retempering: { 'Rune II+': 2, 'Cut+ jewel': 1 },
  "Runesmith's Base": { 'Identical rune I': 2 },
  "Runesmith's Count": { 'Identical rune I': 3 },
  'Idol Merging': { 'Any jewel': 1 },
  'Idol Fusing': { 'Cut+ jewel': 1 },
  Oathsworn: { 'Rune V+': 1, core_ember: 3 },
  'Resist Turning': { 'Rune I–IV': 1, core_ember: 1 },
  'Idol Resist Turning': { 'Rune I–IV': 2, core_ember: 1 },
  Regrading: { 'Rune II+': 1, 'Cut+ jewel': 1 },
  'Regrading, Grade 90+': { 'Rune III+': 1, 'Cut+ jewel': 2 },
  'Red Reawakening': { 'Cut+ jewel': 2 },
  'Red Retempering': { 'Rune IV+': 1, 'Faceted+ jewel': 1 },
  'Dwarven Carving': { 'Rune III–IV': 1, 'Cut+ jewel': 2 },
  'Socket Boring': { 'Any rune': 1, 'Any jewel': 1 },
  Oathmark: { 'Rune V+': 1, 'Radiant jewel': 1 },
  'Blank Slate': { 'Rune II+': 2 },
  'Idol Mending': { 'Rune III–IV': 1, 'Cut+ jewel': 1, core_ember: 2 },
  'Dwarven Mending': { 'Rune III–IV': 1, 'Cut+ jewel': 1, core_ember: 3 },
  'Idol Filling': { 'Rune III–IV': 1, 'Cut+ jewel': 2, core_ember: 4 },
  'Idol Tempering': { 'Rune III–IV': 1 },
  'Idol Turning': { 'Rune I–II': 1 },
  Awakening: { 'Cut+ jewel': 2 },
  Restring: { 'Any jewel': 1 },
  'Family Infusing': { 'Rough jewel': 2 },
  'Family Imbuing': { 'Any jewel': 1 },
  'Family Reforge': { 'Any jewel': 3 },
};
export const sessionRecipes = [
  ...forgeLabs,
  ...cubeRecords
    .filter((r) => cubeOps.has(r.recipe))
    .map((r) => ({ ...r, materialCosts: cubeCosts[r.recipe] })),
];
export const materialRecipes = cubeRecords.filter((r) => ['Runes', 'Jewels'].includes(r.family));
export const cubeWorkshops = [
  ...cubeLabs,
  ...cubeRecords.filter((r) => ['SigilBind', 'OathBind'].includes(r.op)),
  ...materialRecipes.filter((r) => !cubeLabs.some((l) => l.recipe === r.recipe)),
  ...sessionRecipes.filter(
    (r) => r.category === 'cube' && !cubeLabs.some((l) => l.recipe === r.recipe),
  ),
];

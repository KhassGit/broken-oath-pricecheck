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
export const dropSourcePages = new Map();
for (const drop of Object.values(uniqueDrops)) {
  for (const source of drop.sources) {
    const name = source.split(' · ')[0];
    if (dropSourcePages.has(name)) continue;
    let page = database.find((g) => g.title.split('|').some((t) => norm(t) === norm(name)));
    if (!page) {
      const rows = wikiRecords
        .find((r) => r.id === 'boss-drops')
        .rows.filter(([, s]) => s.split(' · ')[0] === name);
      page = {
        id: 'drop-source-' + norm(name),
        category: 'loot',
        group: 'sources',
        title: name,
        recipe: name,
        encounterGuide:
          name === 'Riven Lord'
            ? codex.find((g) => g.title === 'Your Oath: the Riven Lords')?.id
            : undefined,
        paragraphs: [],
        headers: ['Item|Предмет', 'Source|Источник'],
        rows: rows.length
          ? rows
          : Object.entries(uniqueDrops).flatMap(([id, d]) =>
              d.sources
                .filter((s) => s.split(' · ')[0] === name)
                .map((s) => [cubeItems.uniques.find((u) => u.id === id)?.name || id, s]),
            ),
        imageSrc: './mechanics/boss.webp',
      };
      database.push(page);
    }
    dropSourcePages.set(name, page);
  }
}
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

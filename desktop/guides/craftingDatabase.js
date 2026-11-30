import idols from './idols.json';
import equipment from './equipment.json';
import uniques from './uniques.json';
import materials from './materials.json';
import records from './cubeReference.json';
import { forgeGuides, currencyGuides } from './forgeGuides.js';
export const cubeLabs = [...idols, ...equipment, ...uniques, ...materials];
export const forgeLabIds = [
  'forge_rivenstone',
  'forge_quality81_whet',
  'forge_quality81_rivet',
  'forge_socket',
];
export const forgeLabs = forgeGuides.filter((g) => forgeLabIds.includes(g.id));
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
export const database = [...currencyGuides, ...forgeGuides, ...cubeRecords];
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

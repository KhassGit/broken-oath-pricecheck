import idols from './idols.json';
import equipment from './equipment.json';
import uniques from './uniques.json';
import materials from './materials.json';
import records from './cubeReference.json';

export const cubeLabs = [...idols, ...equipment, ...uniques, ...materials];
export const cubeRecords = records.map((r) => {
  const lab = cubeLabs.find((g) => g.recipe === r.recipe);
  return {
    ...r,
    category: 'cube',
    group: 'operations',
    title: r.displayRecipe || lab?.title || r.recipe,
    icon: lab?.icon || 'i_rune_gebo_r64',
    keys: [r.recipe, r.family, r.keeps, r.uses].filter(Boolean).join(' '),
    lab,
  };
});

// Patch 102 added these descriptions of Quality already retained by the simulator.
const gearWithSockets = 'base, item level, sockets, runes';
const keepQuality = new Map([
  ['item_reforge', [gearWithSockets, gearWithSockets + ', Quality']],
  ['item_imbue', ['base and item level', 'base, item level, Quality']],
  [
    'item_gearfuse',
    [
      'the base and item level of the lowest of the three',
      "the lowest one's base, item level, Quality",
    ],
  ],
  ['item_awaken', [gearWithSockets, gearWithSockets + ', Quality']],
  ['item_reroll', [gearWithSockets, gearWithSockets + ', Quality']],
]);
const socketInputs = 'a magic or rare weapon, body armour, helmet or shield';
const socketIngredients = [
  socketInputs + ' + any rune + any jewel',
  socketInputs + ' + 1 rune + 1 jewel (2 runes = Blank Slate, wipes every line)',
];

// Existing simulators dispatch on the reviewed recipe name, not on the localized title.
export function mergeInstalledCubeRecords(installed, source, curated) {
  const baselines = new Map(source.map((row) => [row.id, row]));
  const descriptions = new Map(curated.map((row) => [row.id, row]));
  return installed.map((row) => {
    const baseline = baselines.get(row.id);
    const record = { ...row };
    for (const key of ['ingredients', 'outcome', 'keeps', 'uses']) {
      if (baseline && baseline[key] === row[key])
        record[key] = descriptions.get(row.id)?.[key] ?? row[key];
    }
    const quality = keepQuality.get(row.id);
    const sameRetention = quality && baseline?.keeps === quality[0] && row.keeps === quality[1];
    const sameSocketCost =
      row.id === 'item_socket' &&
      baseline?.ingredients === socketIngredients[0] &&
      row.ingredients === socketIngredients[1];
    if (
      typeof baseline?.recipe === 'string' &&
      typeof row.recipe === 'string' &&
      row.recipe.trim() &&
      row.recipe !== baseline.recipe &&
      [...new Set([...Object.keys(baseline), ...Object.keys(row)])].every(
        (key) =>
          key === 'recipe' ||
          (key === 'keeps' && sameRetention) ||
          (key === 'ingredients' && sameSocketCost) ||
          JSON.stringify(baseline[key]) === JSON.stringify(row[key]),
      )
    ) {
      record.recipe = baseline.recipe;
      record.displayRecipe = row.recipe;
    }
    return record;
  });
}

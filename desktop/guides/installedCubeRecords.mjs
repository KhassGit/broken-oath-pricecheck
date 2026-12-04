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
    if (
      typeof baseline?.recipe === 'string' &&
      typeof row.recipe === 'string' &&
      row.recipe.trim() &&
      row.recipe !== baseline.recipe &&
      [...new Set([...Object.keys(baseline), ...Object.keys(row)])].every(
        (key) => key === 'recipe' || JSON.stringify(baseline[key]) === JSON.stringify(row[key]),
      )
    ) {
      record.recipe = baseline.recipe;
      record.displayRecipe = row.recipe;
    }
    return record;
  });
}

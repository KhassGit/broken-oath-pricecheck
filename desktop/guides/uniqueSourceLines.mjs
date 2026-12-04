export function uniqueSourceLines(drop) {
  const sources = [...new Set(drop?.sources || [])];
  const base = drop?.weight;
  const zone = drop?.favoured?.zone;
  const multiplier = drop?.favoured?.weightMultiplier;
  const hasWeight = Number.isFinite(base) && base > 0;
  if (zone && !sources.includes(zone)) sources.push(zone);
  return sources.map((source) => {
    if (source === zone && hasWeight && Number.isFinite(multiplier) && multiplier > 0) {
      const expression = base + ' × ' + multiplier + ' = ' + base * multiplier;
      return (
        source +
        ' · favoured weight ' +
        expression +
        '|' +
        source +
        ' · вес с бонусом ' +
        expression
      );
    }
    if (source === 'The Core' && hasWeight && ['Signature', 'Primal'].includes(drop.pool))
      return (
        source +
        ' · catalog base weight ' +
        base +
        '|' +
        source +
        ' · базовый вес в каталоге ' +
        base
      );
    return source;
  });
}

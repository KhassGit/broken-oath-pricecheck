export function uniqueItemTitle(item) {
  const nameKey = item.name.toLowerCase().replace(/[^a-z0-9]+/g, '_');
  const suffix = item.id.split(nameKey + '_')[1] || (item.id.endsWith('_primal') ? 'primal' : '');
  const variant = suffix.replaceAll('_', ' ').replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
  return variant ? item.name + ' · ' + variant : item.name;
}

export function hasDisplayableUniqueMod(line) {
  const template = line.description || line.label;
  if (!template) return false;
  return !/\bX\b|\{v\}/.test(template) || [line.lo, line.hi, line.lo2, line.hi2].some(Number);
}

export function formatUniqueMod(line) {
  const range = (lo, hi) => (lo === hi ? String(lo) : lo + '–' + hi);
  return (line.description || line.label)
    .replace(/\bX\b|\{v\}/g, () => (line.lo || line.hi ? range(line.lo, line.hi) : '…'))
    .replace(/\bY\b/g, () => range(line.lo2, line.hi2))
    .replace(/\+-(?=\d)/g, '-')
    .replace(/\{n\}\|plural\(one=([^,]+),other=([^)]*)\)/g, (_, one, other) =>
      line.lo === 1 && line.hi === 1 ? one : other,
    );
}

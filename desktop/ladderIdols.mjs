// Four corners of the five-by-five fossil are unavailable.
export const fossilCells = Array.from({ length: 25 }, (_, i) => i).filter(
  (i) => ![0, 4, 20, 24].includes(i),
);

export function placeIdols(entries, sizes) {
  const tiles = entries.map(({ item, i }) => {
    const size = sizes[item.base.toLowerCase()];
    return { i, size, x: item.gx, y: item.gy };
  });
  const result = {};
  if (tiles.some((t) => !t.size) || tiles.reduce((n, t) => n + t.size[0] * t.size[1], 0) > 21)
    return null;
  const allowed = fossilCells.reduce((mask, i) => mask | (1 << i), 0);
  const choices = tiles
    .map(({ i, size: [w, h], x, y }) => {
      const options = [];
      for (const cell of fossilCells) {
        const col = cell % 5,
          row = Math.floor(cell / 5);
        if (
          col + w > 5 ||
          row + h > 5 ||
          (Number.isInteger(x) && Number.isInteger(y) && (col !== x || row !== y))
        )
          continue;
        let mask = 0;
        for (let dy = 0; dy < h; dy++)
          for (let dx = 0; dx < w; dx++) mask |= 1 << (cell + dy * 5 + dx);
        if ((mask & allowed) === mask)
          options.push({
            mask,
            gridColumn: col + 1 + ' / span ' + w,
            gridRow: row + 1 + ' / span ' + h,
          });
      }
      return { i, options };
    })
    .sort((a, b) => a.options.length - b.options.length);
  const seen = choices.map(() => new Set());
  function fit(index, used) {
    if (index === choices.length) return true;
    if (seen[index].has(used)) return false;
    seen[index].add(used);
    const { i, options } = choices[index];
    for (const { mask, gridColumn, gridRow } of options) {
      if (!(used & mask) && fit(index + 1, used | mask)) {
        result[i] = { gridColumn, gridRow };
        return true;
      }
    }
    return false;
  }
  return fit(0, 0) ? result : null;
}

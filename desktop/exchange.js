export function unitPriceEntries(prices, count) {
  if (!Number.isFinite(count) || count <= 0) return [];
  const entries = Object.entries(prices ?? {});
  if (!entries.every(([, amount]) => Number.isFinite(amount) && amount >= 0)) return [];
  return entries.map(([coin, amount]) => [coin, amount / count]);
}

export function inSilver(prices, count, book) {
  const entries = unitPriceEntries(prices, count);
  if (!entries.length) return null;
  let total = 0;
  for (const [coin, amount] of entries) {
    const rate = coin === 'gloomsilver' ? 1 : book?.[coin]?.rate;
    if (!(rate > 0)) return null;
    total += amount * rate;
  }
  return total;
}

export function comparePriceBaskets(a, countA, b, countB) {
  const validA = unitPriceEntries(a, countA).length > 0,
    validB = unitPriceEntries(b, countB).length > 0;
  if (!validA || !validB) return Number(validB) - Number(validA);
  const coins = Object.keys(a).sort();
  const group = coins.join('+').localeCompare(Object.keys(b).sort().join('+'));
  if (group) return group;
  for (const coin of coins) {
    const difference = a[coin] / countA - b[coin] / countB;
    if (difference) return difference;
  }
  return 0;
}

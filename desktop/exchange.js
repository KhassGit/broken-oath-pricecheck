export function inSilver(prices, count, book) {
  const entries = Object.entries(prices || {});
  if (!entries.length || !(count > 0)) return null;
  let total = 0;
  for (const [coin, amount] of entries) {
    const rate = coin === 'gloomsilver' ? 1 : book?.[coin]?.rate;
    if (!(rate > 0)) return null;
    total += amount * rate;
  }
  return total / count;
}

export function comparePriceBaskets(a, countA, b, countB) {
  const coins = Object.keys(a).sort();
  const group = coins.join('+').localeCompare(Object.keys(b).sort().join('+'));
  if (group) return group;
  for (const coin of coins) {
    const difference = a[coin] / countA - b[coin] / countB;
    if (difference) return difference;
  }
  return 0;
}

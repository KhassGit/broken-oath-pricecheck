export function inSilver(prices, count, book, statistical = false) {
  const entries = Object.entries(prices || {});
  if (!entries.length || !(count > 0)) return null;
  let total = 0;
  for (const [coin, amount] of entries) {
    const rate =
      coin === 'gloomsilver' ? 1 : coin === 'rivenstone' && !statistical ? 60 : book?.[coin]?.rate;
    if (!(rate > 0)) return null;
    total += amount * rate;
  }
  return total / count;
}

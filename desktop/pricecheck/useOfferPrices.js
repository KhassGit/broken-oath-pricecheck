import { computed } from 'vue';
import { currencyList } from '../marketArt';
import { comparePriceBaskets, inSilver, unitPriceEntries } from '../exchange';
export function useOfferPrices(hits, currency, catalog, buyout) {
  const coins = computed(() => currencyList(hits.value.flatMap((r) => Object.keys(r[4] ?? {}))));
  function silver(r) {
    return inSilver(r[4], r[7], catalog.value.exchange) ?? Infinity;
  }
  const currencyHits = computed(() =>
    currency.value ? hits.value.filter((row) => row[4]?.[currency.value] != null) : hits.value,
  );
  const emptyPriceReason = computed(() => {
    if (display.value.length || !hits.value.length) return '';
    return currencyHits.value.length ? 'price' : 'currency';
  });
  const display = computed(() =>
    currencyHits.value
      .filter((r) => {
        const { min, max } = buyout.value;
        if (min === '' && max === '') return true;
        const amount = currency.value
          ? unitPriceEntries(r[4], r[7]).length === 1
            ? r[4][currency.value] / r[7]
            : NaN
          : silver(r);
        return (
          Number.isFinite(amount) &&
          (min === '' || amount >= Number(min)) &&
          (max === '' || amount <= Number(max))
        );
      })
      .slice()
      .sort(
        (a, b) =>
          silver(a) - silver(b) ||
          Number(!unitPriceEntries(a[4], a[7]).length) -
            Number(!unitPriceEntries(b[4], b[7]).length) ||
          Number(!!a[4]?.rivenstone) - Number(!!b[4]?.rivenstone) ||
          comparePriceBaskets(a[4], a[7], b[4], b[7]),
      ),
  );
  const groups = computed(() => {
    const g = {};
    for (const r of display.value) {
      const entries = unitPriceEntries(r[4], r[7]);
      if (entries.length !== 1) continue;
      const [c, n] = entries[0];
      (g[c] ??= []).push(n);
    }
    return Object.entries(g)
      .sort((a, b) => b[1].length - a[1].length)
      .map(([c, a]) => {
        a.sort((i, j) => i - j);
        const i = Math.floor(a.length / 2);
        return {
          c,
          min: a[0],
          max: a[a.length - 1],
          mid: a.length % 2 ? a[i] : (a[i - 1] + a[i]) / 2,
          n: a.length,
        };
      });
  });
  const countSeller = computed(
    () => new Set(display.value.map((r) => r[5]?.trim().toLowerCase()).filter(Boolean)).size,
  );

  return { coins, display, groups, countSeller, emptyPriceReason };
}

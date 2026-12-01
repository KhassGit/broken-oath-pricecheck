import { computed } from 'vue';
import { currencyList } from '../marketArt';
import { inSilver } from '../exchange';
export function useOfferPrices(hits, currency, catalog, buyout) {
  const coins = computed(() => currencyList(hits.value.flatMap((r) => Object.keys(r[4]))));
  const priceGroup = (r) => Object.keys(r[4]).sort().join('+');
  function silver(r) {
    return inSilver(r[4], r[7], catalog.value.exchange) ?? Infinity;
  }
  const display = computed(() =>
    hits.value
      .filter((r) => !currency.value || r[4][currency.value] != null)
      .filter((r) => {
        const { min, max } = buyout.value;
        if (min === '' && max === '') return true;
        const amount = currency.value
          ? Object.keys(r[4]).length === 1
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
          Number(!!a[4].rivenstone) - Number(!!b[4].rivenstone) ||
          priceGroup(a).localeCompare(priceGroup(b)) ||
          Object.values(a[4])[0] / a[7] - Object.values(b[4])[0] / b[7],
      ),
  );
  const groups = computed(() => {
    const g = {};
    for (const r of display.value) {
      const entries = Object.entries(r[4]);
      if (entries.length !== 1) continue;
      const [c, n] = entries[0];
      (g[c] ??= []).push(n / r[7]);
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
  const countSeller = computed(() => new Set(display.value.map((r) => r[5])).size);

  return { coins, display, groups, countSeller };
}

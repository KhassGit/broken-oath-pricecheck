import { computed, ref, watch } from 'vue';

// Use one market snapshot for the whole table, including duplicate equipped items.
export function gearMedians(history, book) {
  const snapshot = Object.values(history || {}).sort((a, b) =>
    String(b.time).localeCompare(String(a.time)),
  )[0];
  const prices = new Map();
  for (const [base, uid, rarity, , coin, median, , count] of snapshot?.rows || []) {
    const silver = coin === 'gloomsilver' ? 1 : book?.[coin]?.rate;
    const value = coin === 'rivenstone' ? median : (median * silver) / book?.rivenstone?.rate;
    if (!Number.isFinite(value) || value <= 0) continue;
    const key = JSON.stringify([base.toLowerCase(), uid.toLowerCase(), rarity]);
    if (!prices.has(key) || prices.get(key).count < count) prices.set(key, { value, count });
  }
  return prices;
}

export function useLadderValues(heroes, requested, history, book, loadBuild) {
  const gear = ref(new Map());
  const prices = computed(() => gearMedians(history(), book()));
  watch(
    requested,
    async (rows, _, onCleanup) => {
      let cancelled = false;
      onCleanup(() => {
        cancelled = true;
      });
      const pending = rows.filter((h) => h.has_build && !h.gear_keys && !gear.value.has(h.build));
      async function worker() {
        while (!cancelled && pending.length) {
          const h = pending.shift();
          try {
            const payload = await loadBuild(h);
            gear.value.set(
              h.build,
              payload.build.items.map((i) =>
                JSON.stringify([i.base.toLowerCase(), (i.unique || '').toLowerCase(), i.rarity]),
              ),
            );
          } catch {
            /* A missing public build has no gear estimate. */
          }
        }
      }
      await Promise.all(Array.from({ length: Math.min(3, pending.length) }, worker));
    },
    { immediate: true },
  );
  return computed(() =>
    Object.fromEntries(
      heroes.value.map((h) => {
        const items =
          h.gear_keys?.map((parts) => JSON.stringify(parts)) ?? gear.value.get(h.build) ?? [];
        const quoted = items.map((k) => prices.value.get(k)).filter(Boolean);
        return [
          h.hero,
          {
            total: items.length,
            count: quoted.length,
            value: quoted.reduce((sum, p) => sum + p.value, 0),
          },
        ];
      }),
    ),
  );
}

export function compareGearValues(a, b, values, ascending) {
  const first = values[a.hero],
    second = values[b.hero];
  if (!first?.count || !second?.count)
    return Number(!first?.count) - Number(!second?.count) || a.rank - b.rank;
  return (ascending ? first.value - second.value : second.value - first.value) || a.rank - b.rank;
}

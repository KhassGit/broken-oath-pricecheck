<script setup>
import { computed, ref, shallowRef, watch } from 'vue';
import { locale, t } from './locale';
import { coinIcon, coinName } from './marketArt';
import MarketSparkline from './MarketSparkline.vue';
import { loadHistory } from './history';
const p = defineProps({ item: Object, coin: String, rarity: String, exact: Boolean });
const data = shallowRef({}),
  days = ref(
    [1, 7, 30].includes(Number(localStorage.getItem('trend-days')))
      ? Number(localStorage.getItem('trend-days'))
      : 1,
  ),
  status = ref('');
watch(days, (n) => localStorage.setItem('trend-days', String(n)));
async function load() {
  try {
    status.value = 'Загрузка…';
    data.value = await loadHistory();
    status.value = '';
  } catch {
    status.value = 'Не удалось загрузить историю';
  }
}
watch(() => p.item, load, { immediate: true });
const dates = computed(() => Object.keys(data.value).sort());
const unit = computed(() => (!p.coin || p.coin === 'rivenstone' ? 'gloomsilver' : p.coin));
const tier = computed(() => (p.exact ? 'Unique' : p.rarity || p.item.rarity));
const metric = ref('ask');
const points = computed(() => {
  const last = Date.parse(dates.value.at(-1));
  const pts = [];
  for (const date of dates.value) {
    const age = (last - Date.parse(date)) / 86400000;
    if (age >= days.value) continue;
    const row = data.value[date].rows.find(
      (r) =>
        r[0] === p.item.base &&
        r[1] === (p.exact ? p.item.uid : '') &&
        (!tier.value || r[2] === tier.value) &&
        r[4] === unit.value,
    );
    const price = row?.[metric.value === 'ask' ? 6 : 5];
    if (Number.isFinite(price)) pts.push({ date, price, rarity: row[2] });
  }
  return pts;
});
const extent = computed(() => {
  const prices = points.value.map((p) => p.price);
  return prices.length ? [Math.max(...prices), Math.min(...prices)] : [];
});
const stamp = (date) =>
  new Date(date).toLocaleString(locale.value, {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
const movement = computed(() => {
  const rows = points.value;
  if (rows.length < 2) return locale.value === 'ru' ? 'Один снимок' : 'One snapshot';
  const first = rows[0].price,
    last = rows.at(-1).price;
  if (extent.value[0] === extent.value[1])
    return locale.value === 'ru' ? 'Без изменений · 0%' : 'Unchanged · 0%';
  const fraction = first
    ? new Intl.NumberFormat(locale.value, {
        style: 'percent',
        maximumFractionDigits: 2,
        signDisplay: 'exceptZero',
      }).format((last - first) / first)
    : '';
  return (
    first.toLocaleString(locale.value) +
    ' → ' +
    last.toLocaleString(locale.value) +
    (fraction ? ' · ' + fraction : '')
  );
});
function open() {
  window.oath.trend({
    base: p.item.base,
    uid: p.exact ? p.item.uid : '',
    rarity: tier.value || points.value.at(-1)?.rarity || '',
    coin: unit.value,
    days: days.value,
  });
}
</script>
<template>
  <section class="trend">
    <header>
      <select v-model="metric" :aria-label="locale === 'ru' ? 'История цены' : 'Price history'">
        <option value="ask">{{ locale === 'ru' ? 'Минимальная цена' : 'Lowest ask' }}</option>
        <option value="median">{{ t('Медиана') }}</option>
      </select>
      <nav>
        <button v-for="n in [1, 7, 30]" :key="n" :aria-pressed="days === n" @click="days = n">
          {{ n === 1 ? '24 h' : n + ' ' + t('дн.') }}
        </button>
      </nav>
    </header>
    <button class="series" @click="open" :aria-label="t('Открыть в рынке')">
      <template v-if="points.length">
        <span class="values"
          ><b
            >{{ points.at(-1).price.toLocaleString(locale) }}
            <img v-if="coinIcon(unit)" :src="coinIcon(unit)" alt="" /> {{ coinName(unit) }}</b
          >
          <small>{{ movement }}</small></span
        >
        <span class="plot"
          ><span class="axis"
            ><span>{{ extent[0].toLocaleString(locale) }}</span
            ><span v-if="extent[0] !== extent[1]">{{
              extent[1].toLocaleString(locale)
            }}</span></span
          >
          <MarketSparkline
            smooth
            :points="points.map((v) => [Date.parse(v.date) / 86400000, v.price])"
            :currency="coinName(unit)"
            :locale="locale"
        /></span>
        <span class="dates"
          ><span>{{ stamp(points[0].date) }}</span
          ><span v-if="points.length > 1">{{ stamp(points.at(-1).date) }}</span></span
        > </template
      ><small v-else>{{ t(status || 'Нет наблюдений') }}</small>
    </button>
  </section>
</template>
<style scoped>
.trend {
  padding: 5px 2px;
  color: #c2d2db;
}
.trend header,
.values,
.dates {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
.trend nav {
  display: flex;
  gap: 2px;
}
.trend nav button,
.trend select {
  font: inherit;
  font-size: 11px;
  color: #b8cbd3;
  background: transparent;
  padding: 3px 5px;
  border: 0;
  border-radius: 4px;
}
.trend option {
  background: #1b2933;
}
.trend nav [aria-pressed='true'] {
  color: #b5edda;
  background: #29473e;
}
.series {
  width: 100%;
  display: grid;
  gap: 3px;
  text-align: left;
  padding: 3px 0;
  background: none;
  color: inherit;
}
.values b {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 14px;
  color: #d4ede2;
}
.values img {
  width: 16px;
  height: 16px;
}
.values small,
.dates {
  font-variant-numeric: tabular-nums;
  font-size: 11px;
  color: #b9c9d0;
}
.plot {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 8px;
}
.axis {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  font-size: 11px;
}
.axis:has(:only-child) {
  justify-content: center;
}
.series .plot :deep(.spark) {
  display: block;
  width: 100%;
}
.series .plot :deep(svg) {
  display: block;
  width: 100%;
  height: 42px;
}
</style>

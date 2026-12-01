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
    if (row) pts.push({ date, age, price: row[5], rarity: row[2] });
  }
  return pts;
});
const extent = computed(() => {
  const prices = points.value.map((p) => p.price);
  return prices.length ? [Math.max(...prices), Math.min(...prices)] : [];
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
  <div class="trend">
    <button
      class="series"
      @click="open"
      :title="
        [
          t('Открыть в рынке'),
          points.length
            ? points.at(-1).date + ' · ' + t('Снимков за период') + ' ' + points.length
            : t(status || 'Нет наблюдений'),
        ].join(' · ')
      "
    >
      <span
        >{{ t('Медиана') }} · {{ tier }}
        <b v-if="points.length"
          >{{ points.at(-1).price.toLocaleString(locale) }}
          <img
            :title="coinName(unit)"
            v-if="coinIcon(unit)"
            :src="coinIcon(unit)"
            :alt="coinName(unit)"
          />
          {{ coinName(unit) }}</b
        >
        ↗</span
      ><span class="plot" v-if="points.length"
        ><span class="axis"
          ><span>{{ extent[0].toLocaleString(locale) }}</span
          ><span v-if="extent[0] !== extent[1]">{{ extent[1].toLocaleString(locale) }}</span></span
        ><MarketSparkline
          v-if="points.length"
          :points="points.map((v) => [Date.parse(v.date) / 86400000, v.price])"
          :currency="coinName(unit)"
          :locale="locale"
        /> </span
      ><small v-if="!points.length">{{ t(status || 'Нет наблюдений') }}</small>
    </button>
    <div>
      <button v-for="n in [1, 7, 30]" :aria-pressed="days === n" @click="days = n">
        {{ n === 1 ? '24 h' : n + ' ' + t('дн.') }}
      </button>
    </div>
  </div>
</template>
<style scoped>
.trend {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 3px 6px;
  flex-wrap: wrap;
}
.series {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex: 1;
  min-width: 0;
  gap: 8px;
  text-align: left;
  color: #b8c6cf;
  font-size: 11px;
}
.series b {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  color: #eddfbd;
  font-variant-numeric: tabular-nums;
}
.series img {
  width: 14px;
  height: 14px;
}
.series :deep(svg) {
  height: 36px;
  width: clamp(85px, 26vw, 155px);
}
.trend > div {
  display: flex;
  gap: 2px;
}
.trend > div button {
  font-size: 10px;
  padding: 3px 5px;
  border-radius: 4px;
  color: #aabac7;
}
.trend [aria-pressed='true'] {
  background: #24463f;
  color: #b3e8d5;
}
.trend {
  position: relative;
  display: block;
}
.series {
  width: 100%;
  display: grid;
  gap: 4px;
}
.series > span:first-child {
  padding-right: 135px;
}
.trend > div {
  position: absolute;
  right: 4px;
  top: 2px;
}
.series .plot {
  display: grid;
  align-items: stretch;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 8px;
}
.axis {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  font-variant-numeric: tabular-nums;
  color: #c2d8d0;
}
.axis:has(:only-child) {
  justify-content: center;
}
.series .plot :deep(svg) {
  height: 38px;
  width: 100%;
}
.plot :deep(circle) {
  r: 1;
}
</style>

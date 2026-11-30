<script setup>
import { computed, ref, shallowRef, watch } from 'vue';
import { locale, t } from './locale';
import { coinIcon, coinName } from './marketArt';
import { loadHistory } from './history';
const p = defineProps({ item: Object, coin: String, rarity: String, exact: Boolean });
const data = shallowRef({}),
  days = ref(Number(localStorage.getItem('trend-days')) === 30 ? 30 : 7),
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
  const values = pts.map((v) => v.price),
    lo = Math.min(...values),
    hi = Math.max(...values);
  return pts.map((v) => ({
    ...v,
    x: 3 + 134 * (1 - v.age / (days.value - 1)),
    y: hi === lo ? 15 : 27 - ((v.price - lo) * 24) / (hi - lo),
  }));
});
const path = computed(() =>
  points.value
    .map((v, i) => (i && points.value[i - 1].age - v.age === 1 ? 'L' : 'M') + v.x + ' ' + v.y)
    .join(' '),
);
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
        >{{ t('Медиана') }}
        <b v-if="points.length"
          >{{ points.at(-1).price.toLocaleString(locale) }}
          <img
            :title="coinName(unit)"
            v-if="coinIcon(unit)"
            :src="coinIcon(unit)"
            :alt="coinName(unit)"
        /></b>
        ↗</span
      ><svg v-if="points.length > 1" viewBox="0 0 140 30">
        <path :d="path" fill="none" stroke="currentColor" stroke-width="1.6" />
        <circle v-for="v in points" :key="v.date" :cx="v.x" :cy="v.y" r="2">
          <title>{{ v.date }} · {{ v.price }}</title>
        </circle></svg
      ><small v-if="!points.length">{{ t(status || 'Нет наблюдений') }}</small>
    </button>
    <div>
      <button v-for="n in [7, 30]" :aria-pressed="days === n" @click="days = n">
        {{ n }} {{ t('дн.') }}
      </button>
    </div>
  </div>
</template>
<style scoped>
.trend {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 4px 16px;
}
.series {
  min-width: 0;
  display: grid;
  grid-template-columns: 1fr 90px;
  align-items: center;
  gap: 0 6px;
  text-align: left;
  font-size: 11px;
  color: #bfd5cc;
}
.series small {
  font-size: 10px;
}
.series svg {
  width: 90px;
  height: 22px;
  grid-row: span 2;
  color: #7ed4ad;
  fill: currentColor;
}
.trend > div {
  display: flex;
  gap: 2px;
  white-space: nowrap;
}
.trend > div button {
  font-size: 11px;
  padding: 3px 5px;
  border-radius: 4px;
  color: #aeb8c8;
}
.trend [aria-pressed='true'] {
  background: #364150;
  color: white;
}
.series {
  grid-template-columns: auto auto;
}
.series small {
  grid-column: 1;
}
.series b {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: #f1e4bc;
}
.series img {
  width: 16px;
  height: 16px;
}
.series span {
  white-space: nowrap;
}
.trend {
  flex-wrap: wrap;
  padding: 0;
}
.series {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 4px;
}
.series svg {
  width: 56px;
  height: 17px;
}
.series img {
  width: 14px;
  height: 14px;
}
</style>

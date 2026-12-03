<script setup>
import { computed } from 'vue';
import { coinIcon, coinName, itemIcon } from './marketArt';
import { locale, t } from './locale';
import MarketSparkline from './MarketSparkline.vue';
const props = defineProps({
  row: { type: Array, default: undefined },
  name: { type: String, default: undefined },
  base: { type: String, default: undefined },
  points: { type: Array, default: undefined },
  historyLoading: Boolean,
  historyError: Boolean,
  referenceMarket: { type: [String, Boolean], default: undefined },
});
defineEmits(['retry-history']);
const days = defineModel('days', { type: Number });
const art = computed(() => itemIcon(props.row[0], props.row[1]));
const latest = computed(() =>
  props.points?.findLast(
    (p) =>
      Array.isArray(p) && Number.isFinite(p[0]) && (Number.isFinite(p[1]) || Number.isFinite(p[2])),
  ),
);
</script>
<template>
  <article class="card">
    <div class="item">
      <img
        v-if="art"
        :key="art"
        :src="art"
        alt=""
        class="art"
        @error="$event.target.hidden = true"
      />
      <div>
        <small
          >{{ t(row[2]) }}<template v-if="base && base !== name"> · {{ base }}</template></small
        >
        <h1>{{ name }}</h1>
        <div class="actions"><slot name="actions" /></div>
        <slot />
      </div>
    </div>
    <div class="plot">
      <small v-if="referenceMarket"
        >{{ t('Справочные цены публичной лиги') }} · {{ referenceMarket }}</small
      >
      <header>
        <div>
          <span v-if="Number.isFinite(latest?.[1])" class="median">{{ t('Медиана') }}</span>
          <b v-if="Number.isFinite(latest?.[1])"
            >{{ latest[1].toLocaleString(locale) }}
            <img v-if="coinIcon(row[4])" :src="coinIcon(row[4])" alt="" /> {{ coinName(row[4]) }}</b
          >
          <span v-if="Number.isFinite(latest?.[2])" class="minimum"
            >{{ t('Мин.') }} {{ latest[2].toLocaleString(locale) }} {{ coinName(row[4]) }}</span
          >
        </div>
        <div class="period">
          <button v-for="n in [1, 7, 30]" :key="n" :aria-pressed="days === n" @click="days = n">
            {{ n === 1 ? '24 h' : n + ' ' + t('дн.') }}
          </button>
        </div>
      </header>
      <MarketSparkline
        v-if="latest"
        large
        :points="points"
        :currency="coinName(row[4])"
        :locale="locale"
      />
      <p v-if="historyLoading && !latest" role="status">{{ t('Загрузка…') }}</p>
      <p v-else-if="historyError" role="status">
        {{ t('Не удалось загрузить историю') }}
        <button type="button" @click="$emit('retry-history')">{{ t('Повторить') }}</button>
      </p>
      <p v-else-if="!latest">{{ t('Нет наблюдений') }}</p>
    </div>
    <slot name="facts" />
    <div v-if="$slots.usage" class="build-summary"><slot name="usage" /></div>
  </article>
</template>
<style scoped>
.plot header > div:first-child {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  column-gap: 0.45em;
  row-gap: 4px;
}
.market-unavailable {
  margin: 0;
  color: #b4c3d1;
}
.median {
  color: #80d8ba;
}
.minimum {
  color: #f4bd75;
  margin-left: 10px;
}
.card {
  display: grid;
  grid-template-columns: minmax(235px, 1fr) minmax(0, 1.65fr);
  align-items: start;
  gap: 16px;
  padding: 22px;
  border: 1px solid #394957;
  background: #1c2935;
  border-radius: 8px;
  margin: 12px 0;
}
.item {
  display: flex;
  align-items: flex-start;
  min-width: 0;
  gap: 12px;
}
.art {
  width: 56px;
  height: 56px;
  flex: none;
  object-fit: contain;
  background: #17212b;
  border: 1px solid #41505a;
  border-radius: 6px;
  padding: 8px;
}
small,
.plot header {
  color: #b4c3d1;
}
h1 {
  margin: 4px 0 10px;
  line-height: 1.15;
}
.plot header,
.period {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 5px;
}
.plot header {
  margin-bottom: 12px;
  flex-wrap: wrap;
}
b {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: #f0d7a1;
}
b img {
  width: 16px;
  height: 16px;
  vertical-align: middle;
  object-fit: contain;
}
button {
  padding: 3px 8px;
  border-radius: 4px;
}
button[aria-pressed='true'] {
  background: #344f58;
  color: white;
}
.item > div {
  min-width: 0;
  overflow-wrap: anywhere;
}
.actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.card > :slotted(.unique-facts) {
  grid-column: 1 / -1;
  max-width: none;
  margin: 0;
}
.build-summary {
  grid-column: 1/-1;
  border-top: 1px solid #394957;
  padding-top: 12px;
}
.build-summary :deep(.usage) {
  padding: 0;
  margin: 0;
  overflow: visible;
}
.build-summary :deep(.usage button) {
  margin: 2px 4px 2px 0;
}
@container market-content (max-width: 640px) {
  .card {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>

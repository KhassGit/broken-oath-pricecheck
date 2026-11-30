<script setup>
import { computed } from 'vue';
import { income } from './income.mjs';
import { coinIcon, coinName } from '../marketArt';
import { locale } from '../locale';
import MarketSparkline from '../MarketSparkline.vue';
const props = defineProps({ sessions: Array, book: Object, compact: Boolean });
const ru = computed(() => locale.value === 'ru');
const cards = computed(() =>
  ['rivenstone', 'gold', 'gloomsilver'].map((id) => ({
    id,
    ...income(props.sessions, props.book, id === 'rivenstone' ? null : id),
  })),
);
const fmt = (n) =>
  n === null
    ? '—'
    : n.toLocaleString(locale.value, {
        notation: n >= 100000 ? 'compact' : 'standard',
        maximumFractionDigits: n >= 1000 ? 1 : 2,
      });
</script>
<template>
  <div class="farm-charts" :class="{ compact }">
    <section v-for="c in cards" :key="c.id" :class="c.id">
      <header><img :src="coinIcon(c.id)" alt="" />{{ coinName(c.id) }}</header>
      <strong>{{ fmt(c.total) }}</strong>
      <small>{{ fmt(c.perHour) }} {{ ru ? 'в час' : '/ hour' }}</small>
      <MarketSparkline
        v-if="c.points.length"
        :points="c.points"
        :currency="coinName(c.id)"
        :locale="locale"
      />
      <div v-else class="empty"></div>
    </section>
  </div>
  <small v-if="cards[0].missing.length" class="missing"
    >{{ ru ? 'Без курса' : 'Unpriced' }} · {{ cards[0].missing.length }}</small
  >
</template>
<style scoped>
.farm-charts {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.5em;
  margin: 0.4em 0;
}
section {
  --accent: #a9dfca;
  min-width: 0;
  background: #192a33;
  border-radius: 5px;
  border-top: 2px solid var(--accent);
  padding: 0.38em 0.5em;
  display: grid;
  gap: 0.12em;
}
.gold {
  --accent: #efc575;
}
.gloomsilver {
  --accent: #b5c9e8;
}
header {
  display: flex;
  align-items: center;
  gap: 0.25em;
  font-size: 0.85em;
  color: var(--accent);
  white-space: nowrap;
}
header img {
  width: 1em;
  height: 1em;
}
strong {
  font-size: 1.35em;
  color: #fcf5e9;
  line-height: 1.2;
  font-variant-numeric: tabular-nums;
}
small {
  color: #bacbd6;
}
.missing {
  font-size: 0.77em;
}
section :deep(svg),
.empty {
  height: 2.5em;
  width: 100%;
}
.compact section :deep(svg),
.compact .empty {
  height: 1.5em;
}
</style>

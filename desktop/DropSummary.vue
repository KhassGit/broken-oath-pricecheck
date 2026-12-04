<script setup>
import { computed } from 'vue';
import { locale } from './locale';
import drops from './uniqueDrops.json';
import { wikiStatus } from './guides/wikiStatus.js';
const looksLikeOdds = (source) => /\b1\/[\d,]+|\d+(?:[.,]\d+)?%/.test(source);
const estimateMarker = (source) =>
  !wikiStatus.verified && looksLikeOdds(source)
    ? (ru.value ? 'Непроверенная оценка: ' : 'Unverified estimate: ') + source
    : source;
const props = defineProps({ drop: { type: Object, default: undefined }, origin: Boolean });
const ru = computed(() => locale.value === 'ru');
const lowest = Math.min(
  ...Object.values(drops)
    .filter((x) => x.pool === 'World' && x.weight > 0)
    .map((x) => x.weight),
);
const pool = computed(() =>
  props.drop?.pool === 'World' ? (ru.value ? 'Общий пул' : 'World pool') : props.drop?.pool,
);
const league = window.oath?.leagueState?.().current.name;
</script>
<template>
  <small
    v-if="drop"
    class="drop-summary"
    :title="
      [
        ...drop.sources.map(estimateMarker),
        league && (ru ? 'Лига поиска: ' : 'Search league: ') + league,
      ]
        .filter(Boolean)
        .join('\n')
    "
  >
    <b>{{ ru ? 'Вес' : 'Weight' }} {{ drop.weight }}</b>
    <span v-if="drop.weight === 0">{{ ru ? 'Вне общего пула' : 'Outside world pool' }}</span>
    <span v-else-if="drop.pool === 'World' && drop.weight === lowest">{{
      ru ? 'Минимальный в общем пуле' : 'Lowest in world pool'
    }}</span>
    <span v-else-if="pool">{{ pool }}</span>
    <span v-for="flag in drop.flags.filter((f) => f !== drop.pool)" :key="flag">{{ flag }}</span>
    <span v-if="origin && drop.sources.length">{{ estimateMarker(drop.sources[0]) }}</span>
  </small>
</template>
<style scoped>
.drop-summary {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 2px 8px;
  line-height: 1.35;
  font-size: 12px;
  color: #b8c6ce;
}
.drop-summary b {
  color: #ebc98e;
  white-space: nowrap;
}
</style>

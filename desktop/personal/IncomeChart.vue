<script setup>
import { computed } from 'vue';
import { income } from './income.mjs';
import MarketSparkline from '../MarketSparkline.vue';
import { coinName, coinIcon } from '../marketArt';
import { locale } from '../locale';
const props = defineProps({
  sessions: { type: Array, default: undefined },
  book: { type: Object, default: undefined },
  compact: Boolean,
  quoteDate: { type: String, default: undefined },
});
const value = computed(() => income(props.sessions, props.book));
const fmt = (n) =>
  n === null ? '—' : n.toLocaleString(locale.value, { maximumFractionDigits: 2 });
const ru = computed(() => locale.value === 'ru');
</script>
<template>
  <section class="earnings" :class="{ compact }">
    <div class="figures">
      <span
        ><img :src="coinIcon('rivenstone')" alt="Rivenstone" /> <b>{{ fmt(value.total) }}</b>
        {{ ru ? 'получено' : 'received' }}</span
      ><span
        ><b>{{ fmt(value.perHour) }}</b> {{ ru ? 'в час' : '/ hour' }}</span
      >
    </div>
    <MarketSparkline
      v-if="value.points.length"
      :points="value.points"
      currency="Rivenstone"
      :locale="locale"
    />
    <small v-if="!compact"
      >{{
        ru
          ? 'Накопленные поступления по текущим котировкам Market'
          : 'Cumulative receipts at current Market quotes'
      }}
      <template v-if="quoteDate">· {{ quoteDate }}</template></small
    >
    <small v-if="value.missing.length" :title="value.missing.map(coinName).join(', ')"
      >{{ ru ? 'Без курса' : 'Unpriced' }} ·
      {{ compact ? value.missing.length : value.missing.map(coinName).join(', ') }}</small
    >
  </section>
</template>
<style scoped>
.earnings {
  display: grid;
  gap: 4px;
  padding: 8px 0;
  color: #aabdc8;
}
.earnings .figures {
  display: flex;
  gap: 14px;
  align-items: center;
}
.figures img {
  width: 1.15em;
  height: 1.15em;
  vertical-align: middle;
}
.figures b {
  font-variant-numeric: tabular-nums;
  color: #f1ddbc;
}
.earnings :deep(svg) {
  height: 62px;
  width: 100%;
}
.earnings small {
  font-size: 0.8em;
}
.compact {
  padding: 0;
  gap: 0;
}
.compact .figures {
  gap: 0.5em;
  justify-content: space-between;
}
.compact :deep(svg) {
  height: 2em;
}
</style>

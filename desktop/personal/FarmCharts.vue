<script setup>
import { computed } from 'vue';
import { income } from './income.mjs';
import { coinIcon, coinName } from '../marketArt';
import { locale } from '../locale';
import MarketSparkline from '../MarketSparkline.vue';
const props = defineProps({ sessions: Array, book: Object, compact: Boolean });
const ru = computed(() => locale.value === 'ru');
const cards = computed(() =>
  ['rivenstone', 'gold'].map((id) => ({
    id,
    ...income(props.sessions, props.book, id === 'rivenstone' ? null : id),
  })),
);
const silver = computed(() => income(props.sessions, props.book, 'gloomsilver'));
const silverFallback = computed(() => cards.value[0].total === null && silver.value.total !== null);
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
      <header v-if="c.id === 'rivenstone' && silverFallback">
        <img :src="coinIcon('gloomsilver')" alt="" />Gloomsilver
      </header>
      <header v-else>
        <img :src="coinIcon(c.id)" alt="" />{{
          c.id === 'rivenstone'
            ? ru
              ? 'Итого в Rivenstone'
              : 'Total in Rivenstone'
            : coinName(c.id)
        }}
      </header>
      <strong>{{ fmt(c.id === 'rivenstone' && silverFallback ? silver.total : c.total) }}</strong>
      <small v-if="c.perHour !== null">{{ fmt(c.perHour) }} {{ ru ? 'в час' : '/ hour' }}</small>
      <small v-if="c.id === 'rivenstone' && silver.perHour !== null" class="silver-hour"
        ><img :src="coinIcon('gloomsilver')" alt="" />{{ fmt(silver.perHour) }}
        {{ ru ? 'серебра/ч' : 'silver/h' }}</small
      >
      <MarketSparkline
        v-if="c.id === 'rivenstone' && silverFallback && silver.points.length"
        :points="silver.points"
        currency="Gloomsilver"
        :locale="locale"
      />
      <MarketSparkline
        v-else-if="c.points.length"
        :points="c.points"
        :currency="coinName(c.id)"
        :locale="locale"
      />
    </section>
  </div>
  <small class="quote exchange"
    >{{ ru ? 'Покупка 1 Rivenstone' : 'Buy 1 Rivenstone' }} ·
    {{
      book.rivenstone?.buy > 0
        ? fmt(book.rivenstone.buy) + ' Gloomsilver'
        : ru
          ? 'нет лотов за Gloomsilver'
          : 'no Gloomsilver ask'
    }}</small
  >
  <small v-if="cards[0].missing.length" class="missing"
    >{{ ru ? 'Без курса' : 'Unpriced' }} · {{ cards[0].missing.length }}</small
  >
</template>
<style scoped>
.quote {
  display: block;
  color: #bbcbd4;
  font-size: 0.8em;
}
.farm-charts {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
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
header img,
.silver-hour img {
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
.silver-hour {
  display: flex;
  align-items: center;
  gap: 0.3em;
  color: #c5d6ef;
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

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
const estimateLabel = computed(() => {
  if (cards.value[0].missing.length) return ru.value ? 'Оценённая часть' : 'Priced portion';
  return ru.value ? 'Оценка фарма' : 'Farm estimate';
});
const silverLabel = computed(() =>
  props.book.rivenstone?.buy > 0
    ? ru.value
      ? 'Из них серебром'
      : 'Includes silver'
    : ru.value
      ? 'Вне оценки'
      : 'Outside estimate',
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
      <header v-if="c.id === 'rivenstone' && silverFallback">
        <img :src="coinIcon('gloomsilver')" alt="" />Gloomsilver
      </header>
      <header v-else>
        <img :src="coinIcon(c.id)" alt="" />{{
          c.id === 'rivenstone' ? estimateLabel : coinName(c.id)
        }}
      </header>
      <strong
        ><span v-if="c.id === 'rivenstone' && !silverFallback && c.total !== null" class="approx"
          >≈ </span
        >{{ fmt(c.id === 'rivenstone' && silverFallback ? silver.total : c.total)
        }}<span v-if="c.id === 'rivenstone' && !silverFallback && c.total !== null" class="unit">
          Rivenstone</span
        ></strong
      >
      <small v-if="c.perHour !== null">{{ fmt(c.perHour) }} {{ ru ? 'в час' : '/ hour' }}</small>
      <small v-if="c.id === 'rivenstone' && silver.perHour !== null" class="silver-hour"
        ><span v-if="!silverFallback" class="silver-label">{{ silverLabel }}</span
        ><span class="silver-value"
          ><img :src="coinIcon('gloomsilver')" alt="" />{{ fmt(silver.perHour) }}
          {{ ru ? 'серебра/ч' : 'silver/h' }}</span
        ></small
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
  <div class="quote exchange">
    <img :src="coinIcon('rivenstone')" alt="" /><span class="exchange-label">{{
      ru ? 'Покупка 1 Rivenstone' : 'Buy 1 Rivenstone'
    }}</span
    ><span>
      {{
        book.rivenstone?.buy > 0
          ? fmt(book.rivenstone.buy) + ' Gloomsilver'
          : ru
            ? 'нет лотов за Gloomsilver'
            : 'No sellers for Gloomsilver in snapshot'
      }}</span
    >
  </div>
  <small v-if="cards[0].missing.length" class="missing"
    >{{ ru ? 'Без курса' : 'Unpriced' }} · {{ cards[0].missing.length }}</small
  >
</template>
<style scoped>
.quote {
  display: flex;
  align-items: center;
  gap: 0.4em;
  flex-wrap: wrap;
  padding: 0.35em 0.5em;
  border-left: 2px solid #e8c477;
  background: #192a33;
  border-radius: 3px;
  color: #bbcbd4;
  font-size: 0.94em;
}
.exchange img {
  width: 1.15em;
  height: 1.15em;
}
.exchange-label {
  font-weight: 700;
  color: #f3d899;
}
.farm-charts {
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr);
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
  overflow-wrap: anywhere;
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
.silver-hour {
  flex-wrap: wrap;
  border-top: 1px solid #36454f;
  padding-top: 0.22em;
}
.silver-value {
  display: inline-flex;
  align-items: center;
  gap: 0.25em;
  font-variant-numeric: tabular-nums;
}
.silver-label,
.unit,
.approx {
  color: #b6c8c8;
}
.unit {
  font-size: 0.58em;
  font-weight: 500;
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

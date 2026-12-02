<script setup>
import { computed } from 'vue';
import { locale } from '../locale';
import { coinIcon, coinName, itemIcon } from '../marketArt';
import drops from '../uniqueDrops.json';
import catalogue from '../guides/cubeItems.json';
import { lootEstimate } from './lootEstimate.mjs';
const props = defineProps({ sessions: Array, quotes: Object, date: String, compact: Boolean });
const tr = (en, ru) => (locale.value === 'ru' ? ru : en);
const stats = computed(() => lootEstimate(props.sessions, props.quotes, props.date));
const chase = computed(() =>
  stats.value.rows.filter(
    (r) => r.kind === 'item' && drops[r.id]?.flags?.includes('Chase') && r.hour,
  ),
);
const names = new Map(catalogue.uniques.map((i) => [i.id, i]));
const name = (r) =>
  r.kind === 'coin' ? coinName(r.id) : names.get(r.id)?.name || r.id.replaceAll('_', ' ');
const fmt = (n) =>
  n == null
    ? '—'
    : n.toLocaleString(locale.value, { maximumFractionDigits: n > 0 && n < 0.01 ? 5 : 2 });
const confidence = (r) => {
  if (r.kind === 'coin' && r.id === 'rivenstone') return '';
  if (!r.quote) return tr('No comparable asks', 'Нет сопоставимых лотов');
  if (!stats.value.fresh) return tr('Snapshot older than 6 h', 'Снимок старше 6 ч');
  if (r.quote.sellers < 3) return tr('Thin market', 'Мало продавцов');
  if (r.rate === null) return tr('Prices disagree', 'Большой разброс цен');
  return '';
};
const description = computed(() =>
  [
    ...chase.value.map((r) => name(r) + ' ×' + r.hour),
    ...stats.value.rows
      .filter((r) => r.hour && r.rate === null)
      .map(
        (r) =>
          name(r) +
          ' · ' +
          (r.quote
            ? fmt(r.quote.low) +
              '–' +
              fmt(r.quote.high) +
              ' ◆ · ' +
              r.quote.sellers +
              ' ' +
              tr('sellers', 'продавцов')
            : tr('No quote', 'Нет цены')),
      ),
  ].join('\n'),
);
</script>
<template>
  <div class="loot-value" :title="description">
    <span>{{ tr('Loot · last hour', 'Добыча за час') }}</span>
    <strong
      >{{ stats.converted ? '≈ ' : '' }}{{ fmt(stats.hour) }}
      <img :src="coinIcon('rivenstone')" alt="Rivenstone"
    /></strong>
    <span v-if="chase.length">★ {{ chase.reduce((n, r) => n + r.hour, 0) }} Chase</span>
    <small v-if="stats.unknown">{{ tr('Unpriced', 'Без оценки') }} · {{ stats.unknown }}</small>
  </div>
  <details v-if="!compact && stats.rows.length" class="loot-detail">
    <summary>{{ tr('Loot valuation', 'Оценка добычи') }}</summary>
    <p>
      {{ tr('Priced loot since reset', 'Оценено после сброса') }} ·
      {{
        fmt(
          stats.rows.some((r) => r.total && r.rate !== null) || !stats.rows.length
            ? stats.total
            : null,
        )
      }}
      ◆
    </p>
    <table>
      <thead>
        <tr>
          <th>{{ tr('Pickup', 'Подбор') }}</th>
          <th>{{ tr('Last hour', 'За час') }}</th>
          <th>{{ tr('Since reset', 'После сброса') }}</th>
          <th>{{ tr('Unit price', 'Цена за шт.') }} ◆</th>
          <th>{{ tr('Value · last hour', 'Стоимость за час') }} ◆</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="r in stats.rows" :key="r.kind + r.id">
          <td>
            <img
              :src="r.kind === 'coin' ? coinIcon(r.id) : itemIcon(names.get(r.id)?.base, r.id)"
              alt=""
            />
            {{ name(r) }} <small v-if="drops[r.id]?.flags?.includes('Chase')">★ Chase</small>
          </td>
          <td>{{ fmt(r.hour) }}</td>
          <td>{{ fmt(r.total) }}</td>
          <td>
            {{ fmt(r.rate) }}
            <small v-if="r.quote"
              >{{ tr('Asks', 'Лоты') }} {{ fmt(r.quote.low) }}–{{ fmt(r.quote.high) }} ·
              {{ r.quote.sellers }} {{ tr('sellers', 'продавцов') }}
            </small>
            <small v-if="confidence(r)">{{ confidence(r) }}</small>
          </td>
          <td>{{ fmt(r.rate === null ? null : r.rate * r.hour) }}</td>
        </tr>
      </tbody>
    </table>
  </details>
</template>
<style scoped>
.loot-value {
  display: flex;
  align-items: center;
  gap: 0.45em;
  flex-wrap: wrap;
  border-inline-start: 2px solid #91cbbb;
  padding-inline: 0.5em;
  font-variant-numeric: tabular-nums;
}
.loot-value strong,
.loot-value small {
  white-space: nowrap;
}
.loot-value small,
.loot-detail small {
  color: #afc3cd;
}
img {
  width: 1.15em;
  height: 1.15em;
  vertical-align: middle;
  object-fit: contain;
}
.loot-detail {
  margin: 0.5em 0;
  overflow-x: auto;
}
.loot-detail summary {
  cursor: pointer;
}
.loot-detail table {
  width: 100%;
  font-variant-numeric: tabular-nums;
}
.loot-detail th,
.loot-detail td {
  text-align: start;
  padding: 4px;
}
.loot-detail small {
  display: block;
}
</style>

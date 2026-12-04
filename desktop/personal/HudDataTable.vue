<script setup>
import { computed, ref, inject, watch } from 'vue';
import { locale } from '../locale';
const props = defineProps({
  columns: { type: Array, default: undefined },
  sortId: { type: String, default: undefined },
  headerIcons: { type: Object, default: undefined },
  rows: { type: Array, default: undefined },
  emptyText: { type: String, default: undefined },
  initial: { type: String, default: undefined },
  value: { type: Function, default: undefined },
  identify: { type: Function, default: undefined },
});
const sorts = inject('rift-table-sort', null);
const saved = sorts?.get(props.sortId);
const key = ref(saved?.key ?? props.initial),
  asc = ref(saved?.asc ?? false);
function choose(k) {
  page.value = 0;
  asc.value = k === key.value ? !asc.value : ['name', 'zone', 'reason'].includes(k);
  key.value = k;
  if (props.sortId) sorts?.set(props.sortId, { key: k, asc: asc.value });
}
const ordered = computed(() =>
  [...(props.rows ?? [])].sort((a, b) => {
    const x = props.value(a, key.value),
      y = props.value(b, key.value);
    const xMissing = x == null || x === '' || x === '—';
    const yMissing = y == null || y === '' || y === '—';
    if (xMissing || yMissing) return Number(xMissing) - Number(yMissing);
    return (
      (asc.value ? 1 : -1) * (typeof x === 'string' ? x.localeCompare(y, locale.value) : x - y)
    );
  }),
);
const pageSize = 50;
const page = ref(0);
const pages = computed(() => Math.max(1, Math.ceil(ordered.value.length / pageSize)));
watch(
  pages,
  (n) => {
    if (page.value >= n) page.value = n - 1;
  },
  { flush: 'sync' },
);
const visible = computed(() =>
  ordered.value.slice(page.value * pageSize, (page.value + 1) * pageSize),
);
function reveal(id) {
  const index = ordered.value.findIndex((row) => props.identify(row) === id);
  if (index >= 0) page.value = Math.floor(index / pageSize);
}
defineExpose({ reveal });
</script>
<template>
  <table class="hud-data-table">
    <colgroup>
      <col v-for="c in columns" :key="c[0]" :style="{ width: c[3] }" />
    </colgroup>
    <thead>
      <tr>
        <th
          v-for="c in columns"
          :key="c[0]"
          scope="col"
          :class="{ 'map-cell': c[0] === 'zone' }"
          :aria-sort="key === c[0] ? (asc ? 'ascending' : 'descending') : undefined"
        >
          <div v-if="$slots['header-' + c[0]]" class="filter-heading">
            <slot :name="'header-' + c[0]" /><button
              :aria-label="
                (locale === 'ru' ? 'Сортировать: ' : 'Sort by ') + (locale === 'ru' ? c[2] : c[1])
              "
              @click="choose(c[0])"
            >
              {{ key === c[0] ? (asc ? '↑' : '↓') : '↕' }}
            </button>
          </div>
          <button v-else @click="choose(c[0])">
            <span class="sort-caption">
              <img
                v-if="headerIcons?.[c[0]]"
                :src="headerIcons[c[0]]"
                width="18"
                height="18"
                alt=""
              />
              <span class="sort-label">{{ locale === 'ru' ? c[2] : c[1] }}</span>
              <span class="sort-arrow" aria-hidden="true">{{
                key === c[0] ? (asc ? '↑' : '↓') : '↕'
              }}</span></span
            >
          </button>
        </th>
      </tr>
    </thead>
    <tbody>
      <tr v-if="!visible.length">
        <td :colspan="columns.length" class="table-empty">
          {{ emptyText || (locale === 'ru' ? 'Нет записей' : 'No records') }}
        </td>
      </tr>
      <template v-for="r in visible" :key="identify(r)"
        ><tr>
          <slot :row="r" />
        </tr>
        <slot name="detail" :row="r"
      /></template>
    </tbody>
  </table>
  <nav
    v-if="pages > 1"
    class="hud-pagination"
    :aria-label="locale === 'ru' ? 'Страницы таблицы' : 'Table pages'"
  >
    <button
      type="button"
      :disabled="page === 0"
      :aria-label="locale === 'ru' ? 'Предыдущая страница' : 'Previous page'"
      @click="page--"
    >
      ‹
    </button>
    <span
      >{{ page * pageSize + 1 }}–{{ Math.min((page + 1) * pageSize, ordered.length) }} /
      {{ ordered.length }}</span
    >
    <button
      type="button"
      :disabled="page + 1 >= pages"
      :aria-label="locale === 'ru' ? 'Следующая страница' : 'Next page'"
      @click="page++"
    >
      ›
    </button>
  </nav>
</template>
<style>
.hud-pagination {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  padding: 5px;
  font-variant-numeric: tabular-nums;
}
.hud-pagination button {
  padding: 3px 10px;
}
.hud-pagination button:disabled {
  opacity: 0.45;
}
.filter-heading {
  display: flex;
  align-items: center;
}
.hud-data-table .filter-heading > button:first-child {
  min-width: 0;
  flex: 0 1 auto;
  width: auto;
}
.hud-data-table .filter-heading > button:last-child {
  width: 24px;
  flex: none;
  text-align: center;
  padding: 0;
}
.hud-data-table {
  width: 100%;
  table-layout: fixed;
  border-collapse: collapse;
  user-select: none;
  font-variant-numeric: tabular-nums;
}
.hud-data-table .item-col {
  width: 42%;
}
.hud-data-table .time-col {
  width: 21%;
}
.hud-data-table .count-col {
  width: 9%;
}
.hud-data-table thead {
  background: #304551;
  color: #dfebef;
}
.hud-data-table th,
.hud-data-table td {
  text-align: right;
  padding: 4px 10px;
  border-bottom: 1px solid #334752;
}
.hud-data-table :is(td, th):nth-child(-n + 2) {
  text-align: left;
}
.hud-data-table td.table-empty {
  padding: 12px 10px;
  color: #b2c0cb;
}
.hud-data-table th {
  padding: 0;
}
.hud-data-table th button {
  width: 100%;
  min-height: 32px;
  text-align: inherit;
  padding: 4px 10px;
  color: inherit;
  background: transparent;
  border: 0;
  cursor: pointer;
}
.hud-data-table th button img {
  display: inline-block;
  vertical-align: middle;
  margin-inline-end: 4px;
}
.hud-data-table th button .sort-caption {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  max-width: 100%;
  white-space: normal;
  color: inherit;
}
.hud-data-table th button .sort-label {
  min-width: 0;
  overflow-wrap: anywhere;
}
.hud-data-table th button .sort-arrow {
  flex: none;
  color: #8da2af;
}
.hud-data-table th[aria-sort] button,
.hud-data-table th button:hover {
  color: #a7e2d0;
  background: #27434a;
}
.hud-data-table tbody tr {
  background: #182832;
}
.hud-data-table tbody tr:nth-child(even) {
  background: #20323d;
}
.hud-data-table tbody tr:is(:hover, :focus-within) {
  background: #2b404c;
}
.hud-data-table td {
  overflow-wrap: anywhere;
}
.hud-data-table th button:focus-visible {
  outline: 2px solid #91cbbb;
  outline-offset: -2px;
}
@media (max-width: 700px) {
  .hud-data-table :is(td, th button) {
    padding-inline: 4px;
  }
}
</style>

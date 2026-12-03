<script setup>
import { computed, ref } from 'vue';
import { locale, t } from '../locale';
const props = defineProps({
  headers: { type: Array, default: undefined },
  rows: { type: Array, default: undefined },
  cell: { type: Function, default: undefined },
});
const column = ref(-1);
const descending = ref(false);
function value(row, i) {
  const raw = props.cell(row, i);
  if (typeof raw === 'number') return raw;
  const text = String(raw ?? '').trim();
  if (!text || /^[—–-]$/.test(text)) return null;
  const fraction = /^(\d+)\s*\/\s*(\d+)$/.exec(text);
  if (fraction && Number(fraction[2])) return Number(fraction[1]) / Number(fraction[2]);
  const numericText = locale.value === 'ru' ? text.replace(/(\d),(?=\d)/g, '$1.') : text;
  const number = /^[≈~]?\s*([+-]?\d+(?:\.\d+)?)(?:[–—]([+-]?\d+(?:\.\d+)?))?\s*%?$/.exec(
    numericText,
  );
  return number ? Number(number[2] ?? number[1]) : text;
}
function toggle(i) {
  descending.value =
    column.value === i
      ? !descending.value
      : props.rows.some((row) => typeof value(row, i) === 'number');
  column.value = i;
}
const sorted = computed(() =>
  column.value < 0
    ? props.rows
    : [...props.rows].sort((a, b) => {
        const x = value(a, column.value),
          y = value(b, column.value);
        if (x == null || y == null) return Number(x == null) - Number(y == null);
        if (typeof x !== typeof y) return typeof x === 'number' ? -1 : 1;
        const order =
          typeof x === 'number' ? x - y : x.localeCompare(y, locale.value, { numeric: true });
        return descending.value ? -order : order;
      }),
);
</script>
<template>
  <table>
    <thead>
      <tr>
        <th
          v-for="(header, i) in headers"
          :key="i"
          scope="col"
          :aria-sort="column === i ? (descending ? 'descending' : 'ascending') : undefined"
        >
          <button type="button" @click="toggle(i)">
            {{ header }}
            <span aria-hidden="true">{{ column === i ? (descending ? '↓' : '↑') : '↕' }}</span>
          </button>
        </th>
      </tr>
    </thead>
    <tbody>
      <slot v-if="sorted.length" :rows="sorted" />
      <tr v-else>
        <td :colspan="headers.length" class="wiki-table-empty">
          <slot name="empty">{{ t('Нет совпадений') }}</slot>
        </td>
      </tr>
    </tbody>
  </table>
</template>
<style scoped>
.wiki-table-empty {
  padding: 12px;
  text-align: start;
}
th button {
  font: inherit;
  color: inherit;
  background: transparent;
  border: 0;
  text-align: inherit;
  width: 100%;
  padding: 0;
  cursor: pointer;
}
th button:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: 2px;
}
th[aria-sort] button,
th button:hover {
  color: #a7e2d0;
}
</style>

<script setup>
import { computed, ref } from 'vue';
import { locale } from '../locale';
import { translate, normalizeWikiSearch } from './catalog.mjs';
const props = defineProps({
  title: { type: String, default: undefined },
  headers: { type: Array, default: undefined },
  rows: { type: Array, default: undefined },
  numeric: { type: Array, default: undefined },
  initial: { type: Number, default: undefined },
});
const column = ref(props.initial ?? 0);
const descending = ref(props.numeric.includes(column.value));
const query = ref('');
defineExpose({
  snapshot: () => ({ column: column.value, descending: descending.value, query: query.value }),
  restore(state) {
    column.value = state.column;
    descending.value = state.descending;
    query.value = state.query;
  },
});
const tr = (s) => translate(String(s), locale.value);
function toggle(i) {
  descending.value = column.value === i ? !descending.value : props.numeric.includes(i);
  column.value = i;
}
function bestRoll(cell) {
  // A range uses its best endpoint. Each socket or modifier line has its own roll.
  const values = String(cell)
    .split(' · ')
    .flatMap((line) => {
      const m = line
        .replaceAll('−', '-')
        .match(/([+-]?\d+(?:\.\d+)?)(?:[–—]([+-]?\d+(?:\.\d+)?))?/);
      if (!m) return [];
      const sign = /\b(reduced|less)\b/i.test(line) ? -1 : 1;
      return [sign * Number(m[1]), sign * Number(m[2] ?? m[1])];
    });
  return values.length ? Math.max(...values) : null;
}
const visible = computed(() => {
  const terms = normalizeWikiSearch(query.value).trim().split(/\s+/).filter(Boolean);
  return props.rows
    .filter((row) => {
      const haystack = normalizeWikiSearch(
        row.map((cell, i) => (cell === '—' ? '' : tr(cell) + ' ' + tr(props.headers[i]))).join(' '),
      );
      return terms.every((t) => haystack.includes(t));
    })
    .sort((a, b) => {
      const i = column.value;
      let diff;
      if (props.numeric.includes(i)) {
        const x = bestRoll(a[i]),
          y = bestRoll(b[i]);
        if (x == null || y == null)
          return (
            Number(x == null) - Number(y == null) || tr(a[0]).localeCompare(tr(b[0]), locale.value)
          );
        diff = x - y;
      } else {
        const left = tr(a[i]);
        const right = tr(b[i]);
        const missing = Number(left === '—' || !left) - Number(right === '—' || !right);
        if (missing) return missing;
        diff = left.localeCompare(right, locale.value, { numeric: true });
      }
      return (descending.value ? -diff : diff) || tr(a[0]).localeCompare(tr(b[0]), locale.value);
    });
});
</script>
<template>
  <section class="loot-scroll stat-sources">
    <h2>{{ tr(title) }}</h2>
    <div class="wiki-fields">
      <label
        >{{ tr('Search table|Поиск по таблице|搜索表格|표 검색')
        }}<input v-model="query" type="search"
      /></label>
    </div>
    <table>
      <thead>
        <tr>
          <th
            v-for="(h, i) in headers"
            :key="h"
            scope="col"
            :aria-sort="column === i ? (descending ? 'descending' : 'ascending') : undefined"
          >
            <button type="button" @click="toggle(i)">
              {{ tr(h) }}
              <span aria-hidden="true">{{ column === i ? (descending ? '↓' : '↑') : '↕' }}</span>
            </button>
          </th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in visible" :key="JSON.stringify(row)">
          <td v-for="(cell, i) in row" :key="i">
            <slot v-if="i === 0" name="item" :row="row">{{ tr(cell) }}</slot><template v-else>{{
              tr(cell)
            }}</template>
          </td>
        </tr>
        <tr v-if="!visible.length">
          <td :colspan="headers.length">
            {{
              tr(
                rows.length
                  ? 'No matches|Нет совпадений|没有匹配项|일치하는 결과 없음'
                  : 'No entries in this table|В таблице пока нет записей|此表暂无条目|표에 항목이 없습니다',
              )
            }}
          </td>
        </tr>
      </tbody>
    </table>
  </section>
</template>
<style scoped>
.stat-sources {
  margin-block: var(--wiki-pad);
  overflow-x: auto;
}
th button {
  font: inherit;
  color: inherit;
  background: transparent;
  border: 0;
  width: 100%;
  padding: 4px 0;
  cursor: pointer;
  text-align: start;
}
th button:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: 2px;
}
th button:hover,
th[aria-sort] button {
  color: #a6e2d2;
}
</style>

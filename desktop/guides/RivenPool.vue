<script setup>
import WikiTable from './WikiTable.vue';
import { computed, ref } from 'vue';
import { locale } from '../locale';
import AffixBadge from '../AffixBadge.vue';
import data from './cubeItems.json';
import { fits } from './cubeCraft.mjs';

const ru = computed(() => locale.value === 'ru');
const kind = ref('');
const side = ref('');
const availability = ref('yes');
const query = ref('');
const kinds = [...new Set(data.bases.map((b) => b.kind))].sort();
const selectedBases = computed(() => data.bases.filter((b) => b.kind === kind.value));
const matches = computed(() => {
  const keyword = query.value.trim().toLowerCase();
  return data.mods.filter(
    (m) =>
      (!side.value || m.side === side.value) &&
      (!availability.value || Boolean(m.tiers[0]) === (availability.value === 'yes')) &&
      (!kind.value || selectedBases.value.some((b) => fits(m, b))) &&
      [m.label, m.id, m.group, ...m.tags].some((v) => v.toLowerCase().includes(keyword)),
  );
});
function roll(tier) {
  if (!tier) return '—';
  const [lo, hi, lo2, hi2] = tier;
  const range = (a, b) => (a === b ? String(a) : a + '–' + b);
  return range(lo, hi) + (lo2 || hi2 ? ' / ' + range(lo2, hi2) : '');
}
const gemRoll = { skill_level: '+3', skill_level_bow: '+3', skill_level_2h: '+4' };
</script>
<template>
  <section class="pool">
    <h2>
      {{ ru ? 'Каталог аффиксов' : 'Affix catalogue' }}
      <small>{{ matches.length }} / {{ data.mods.length }}</small>
    </h2>
    <p>
      {{
        ru
          ? 'Наличие T0 сверено по ID с Items/affixes_riven95.json. Диапазоны взяты из файлов игры, значения T0 уровня гемов — с рынка. Для крафта нужна подходящая выпавшая строка T1.'
          : 'T0 variants are matched by ID against Items/affixes_riven95.json. Ranges come from game files, with market rolls for T0 gem levels. Crafting requires an eligible naturally rolled T1 line.'
      }}
    </p>
    <div class="filters">
      <input
        v-model="query"
        type="search"
        :placeholder="ru ? 'Название или ID мода' : 'Modifier name or ID'"
        :aria-label="ru ? 'Поиск модификатора' : 'Find modifier'"
      />
      <select v-model="kind" :aria-label="ru ? 'Тип предмета' : 'Item type'">
        <option value="">{{ ru ? 'Все типы предметов' : 'All item types' }}</option>
        <option v-for="k in kinds" :key="k">{{ k }}</option>
      </select>
      <select v-model="side" :aria-label="ru ? 'Тип аффикса' : 'Affix type'">
        <option value="">{{ ru ? 'Все аффиксы' : 'Both affix types' }}</option>
        <option value="Prefix">{{ ru ? 'Префиксы' : 'Prefixes' }}</option>
        <option value="Suffix">{{ ru ? 'Суффиксы' : 'Suffixes' }}</option>
      </select>
      <select v-model="availability" :aria-label="ru ? 'Наличие T0' : 'T0 availability'">
        <option value="yes">{{ ru ? 'Есть T0' : 'Has T0' }}</option>
        <option value="no">{{ ru ? 'Без T0' : 'No T0' }}</option>
        <option value="">{{ ru ? 'Все варианты' : 'All variants' }}</option>
      </select>
    </div>
    <div class="results">
      <WikiTable
        :rows="matches"
        :headers="[ru ? 'Модификатор' : 'Modifier', 'T1', 'T0']"
        :cell="(m, i) => [m.label, m.tiers[1]?.[1], gemRoll[m.id] ?? m.tiers[0]?.[1]][i]"
      >
        <template #default="{ rows: sortedRows }">
          <tr v-for="m in sortedRows" :key="m.id">
            <td>
              <AffixBadge :kind="m.side" /> {{ m.label
              }}<small
                >{{ m.id }} · {{ m.tags.join(', ')
                }}<template v-if="m.exclude.length">
                  · {{ ru ? 'кроме' : 'except' }} {{ m.exclude.join(', ') }}</template
                ></small
              >
            </td>
            <td>{{ roll(m.tiers[1]) }}</td>
            <td>{{ gemRoll[m.id] ?? roll(m.tiers[0]) }}</td>
          </tr>
        </template>
        <template #empty>{{
          ru ? 'По этим фильтрам модификаторов нет.' : 'No modifiers match these filters.'
        }}</template>
      </WikiTable>
    </div>
  </section>
</template>
<style scoped>
.pool {
  margin-top: 1.25rem;
}
h2 small,
td small,
p {
  color: #afc1cb;
}
h2 small {
  font-size: 0.75rem;
  margin-left: 0.5rem;
}
.filters {
  display: flex;
  gap: 0.45rem;
  flex-wrap: wrap;
  margin: 0.75rem 0;
}
input,
select {
  background: #162630;
  color: inherit;
  border: 1px solid #405462;
  border-radius: 4px;
  padding: 0.45rem;
  max-width: 100%;
}
.results {
  max-height: 34rem;
  overflow: auto;
}
table {
  border-collapse: collapse;
  width: 100%;
  text-align: left;
}
.results :deep(th),
td {
  padding: 0.45rem;
  border-bottom: 1px solid #344650;
}
.results :deep(th) {
  position: sticky;
  top: 0;
  background: #263743;
}
td small {
  display: block;
  overflow-wrap: anywhere;
}
</style>

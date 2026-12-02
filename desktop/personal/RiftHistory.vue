<script setup>
import { computed, ref, watch } from 'vue';
import SearchChoice from '../SearchChoice.vue';
import { locale } from '../locale';
import drops from '../uniqueDrops.json';
import catalogue from '../guides/cubeItems.json';
import { itemIcon } from '../marketArt';
const props = defineProps({ sessions: Array });
const categories = [
  ['sigils', 'Sigils', 'Сигилы'],
  ['reds', 'Red drops', 'Красный дроп'],
  ['uniques', 'Unique pickups', 'Подобранные уники'],
  ['chase', 'Chase pickups', 'Подобранные Chase'],
];
const visible = ref(categories.map((c) => c[0]));
try {
  const saved = JSON.parse(localStorage.getItem('rift-history-sections'));
  if (Array.isArray(saved)) visible.value = visible.value.filter((id) => saved.includes(id));
} catch {}
watch(visible, (v) => localStorage.setItem('rift-history-sections', JSON.stringify(v)));
const days = ref(7);
const tr = (en, ru) => (locale.value === 'ru' ? ru : en);
const endTime = (at) =>
  new Date(at).toLocaleString(locale.value, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
function elapsed(n) {
  const seconds = Math.round(n);
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
}
const zoneFilter = ref('');
const obeliskOnly = ref(false);
const periodRuns = computed(() => {
  const cutoff = days.value ? Date.now() - days.value * 86400000 : 0;
  return props.sessions
    .flatMap((s) => s.visits || [])
    .filter((r) => r.at >= cutoff)
    .sort((a, b) => b.at - a.at);
});
const zones = computed(() =>
  [
    ...new Set(
      props.sessions.flatMap((s) => (s.visits || []).map((r) => r.pickups?.zone)).filter(Boolean),
    ),
  ].sort(),
);
const runs = computed(() =>
  periodRuns.value.filter(
    (r) =>
      (!zoneFilter.value || r.pickups?.zone === zoneFilter.value) &&
      (!obeliskOnly.value || r.pickups?.obelisk),
  ),
);
const summary = computed(() => {
  let seconds = 0,
    sigils = 0,
    core = 0,
    covered = 0;
  const items = new Map();
  for (const r of runs.value) {
    seconds += r.seconds;
    if (!r.pickups) continue;
    covered++;
    sigils += r.pickups.sigils;
    core += r.pickups.core;
    for (const [id, n] of Object.entries(r.pickups.items || {}))
      items.set(id, (items.get(id) || 0) + n);
  }
  return { seconds, sigils, core, covered, items: [...items].sort((a, b) => b[1] - a[1]) };
});
const names = computed(() => new Map(catalogue.uniques.map((u) => [u.id, u])));
const redCounts = computed(() =>
  runs.value.flatMap((r) =>
    Number.isSafeInteger(r.pickups?.redDrops) ? [r.pickups.redDrops] : [],
  ),
);
const itemGroups = computed(() => [
  {
    id: 'uniques',
    label: tr('Unique pickups', 'Подобранные уники'),
    rows: summary.value.items.filter(([id]) => names.value.has(id)),
  },
  {
    id: 'chase',
    label: tr('Chase pickups', 'Подобранные Chase'),
    rows: summary.value.items.filter(([id]) => drops[id]?.flags?.includes('Chase')),
  },
]);
const outcome = (r) =>
  ({ clear: tr('Cleared', 'Зачищен'), leave: tr('Left', 'Выход'), death: tr('Death', 'Смерть') })[
    r
  ] || r;
</script>
<template>
  <section class="rift-history">
    <header>
      <h2>{{ tr('Rift history', 'История разломов') }}</h2>
      <div class="periods" :aria-label="tr('Period', 'Период')">
        <button
          v-for="d in [1, 7, 30, 0]"
          :key="d"
          type="button"
          :aria-pressed="days === d"
          @click="days = d"
        >
          {{ d === 1 ? '24 ' + tr('h', 'ч') : d ? d + ' ' + tr('days', 'дн.') : tr('All', 'Всё') }}
        </button>
      </div>
    </header>
    <details>
      <summary>{{ tr('Customize categories', 'Настроить категории') }}</summary>
      <div class="content-filters">
        <label v-for="[id, en, ru] in categories" :key="id"
          ><input type="checkbox" v-model="visible" :value="id" />{{ tr(en, ru) }}</label
        >
      </div>
    </details>
    <div class="content-filters">
      <label
        >{{ tr('Map', 'Карта') }}
        <SearchChoice
          v-model="zoneFilter"
          :label="tr('Map', 'Карта')"
          :options="[
            { value: '', label: tr('All maps', 'Все карты') },
            ...zones.map((z) => ({ value: z, label: z })),
          ]"
      /></label>
      <label
        ><input type="checkbox" v-model="obeliskOnly" />
        {{ tr('Obelisk activated', 'Обелиск активирован') }}</label
      >
    </div>
    <p v-if="!runs.length">
      {{
        tr(
          'No recorded Rift exits in this period.',
          'За этот период выходов из разломов не записано.',
        )
      }}
    </p>
    <template v-else>
      <div class="metrics">
        <div>
          <small>{{ tr('Rift visits', 'Посещения') }}</small><b>{{ runs.length }}</b>
        </div>
        <div>
          <small>{{ tr('Time inside', 'В разломах') }}</small><b>{{ elapsed(summary.seconds) }}</b>
        </div>
        <div>
          <small>{{ tr('Average visit', 'Среднее время') }}</small><b>{{
            elapsed(summary.seconds / runs.length)
          }}</b>
        </div>
      </div>
      <div v-if="visible.includes('sigils')" class="loot">
        <strong>{{ tr('Sigils', 'Сигилы') }}</strong><span
          >Sigils <b>{{ summary.covered ? summary.sigils : '—' }}</b></span
        ><span
          >Core Sigils <b>{{ summary.covered ? summary.core : '—' }}</b></span
        ><small v-if="summary.covered !== runs.length"
          >{{ tr('Recorded visits', 'С данными') }} {{ summary.covered }} / {{ runs.length }}</small
        >
      </div>
      <div v-if="visible.includes('reds')" class="loot">
        <strong>{{ tr('Red drops at map clear', 'Красный дроп при зачистке') }}</strong><b>{{
          redCounts.length ? redCounts.reduce((a, b) => a + b, 0) : '—'
        }}</b
        ><small>{{ tr('Reports', 'Отчёты') }} · {{ redCounts.length }}</small>
      </div>
      <details v-for="group in itemGroups.filter((g) => visible.includes(g.id))" :key="group.id">
        <summary>{{ group.label }} · {{ group.rows.reduce((s, i) => s + i[1], 0) }}</summary>
        <ul>
          <li v-for="[id, n] in group.rows" :key="id">
            <img :src="itemIcon(names.get(id)?.base, id)" alt="" /><span>{{
              names.get(id)?.name || id
            }}</span
            ><b>×{{ n }}</b>
          </li>
        </ul>
      </details>
      <details>
        <summary>{{ tr('Visits', 'Посещения разломов') }} · {{ runs.length }}</summary>
        <div class="rows">
          <table>
            <thead>
              <tr>
                <th>{{ tr('Exit', 'Выход') }}</th>
                <th>{{ tr('Map', 'Карта') }}</th>
                <th>{{ tr('Duration', 'Время') }}</th>
                <th>{{ tr('Outcome', 'Итог') }}</th>
                <th>Sigils</th>
                <th>Core</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="r in runs" :key="r.at">
                <td>{{ endTime(r.at) }}</td>
                <td>
                  {{ r.pickups?.zone || '—' }}
                  <small v-if="r.pickups?.obelisk">{{ tr('Obelisk', 'Обелиск') }}</small>
                </td>
                <td>{{ elapsed(r.seconds) }}</td>
                <td>{{ outcome(r.reason) }}</td>
                <td>{{ r.pickups?.sigils ?? '—' }}</td>
                <td>{{ r.pickups?.core ?? '—' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </details>
    </template>
  </section>
</template>
<style scoped>
.content-filters {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  margin: 10px 0;
}
.rift-history {
  background: #192932;
  border: 1px solid var(--ui-border);
  border-radius: var(--ui-corner);
  padding: 12px;
  margin: 12px 0;
  color: #e3edf0;
  font-variant-numeric: tabular-nums;
}
header,
.periods,
.loot,
li {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
header {
  justify-content: space-between;
}
h2 {
  margin: 0;
}
.periods {
  gap: 2px;
}
.periods button {
  padding: 4px 8px;
}
.periods button[aria-pressed='true'] {
  color: #102825;
  background: #9bd7c5;
}
.metrics {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(110px, 1fr));
  gap: 5px;
  margin: 10px 0;
}
.metrics div {
  display: grid;
  gap: 3px;
  background: #20333e;
  border-top: 2px solid #95cbbb;
  padding: 8px;
}
.metrics b {
  font-size: 1.35em;
}
.metrics small,
.loot small {
  color: #b4c8d3;
}
.loot span {
  background: #233640;
  padding: 3px 7px;
}
.loot b {
  color: #edce95;
}
details {
  border-top: 1px solid #344955;
  margin-top: 8px;
  padding-top: 6px;
}
summary {
  cursor: pointer;
  color: #a6dacb;
}
ul,
.rows {
  max-height: 18rem;
  overflow: auto;
}
ul {
  padding: 0;
}
li {
  padding: 3px 0;
}
li b {
  margin-left: auto;
}
li img {
  width: 24px;
  height: 24px;
  object-fit: contain;
}
li small {
  color: #f3c977;
}
table {
  width: 100%;
  border-collapse: collapse;
}
th,
td {
  text-align: start;
  padding: 4px;
}
thead {
  position: sticky;
  top: 0;
  background: #233640;
}
</style>

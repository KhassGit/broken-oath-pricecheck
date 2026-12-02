<script setup>
import { computed, ref } from 'vue';
import SearchChoice from '../SearchChoice.vue';
import { locale } from '../locale';
import drops from '../uniqueDrops.json';
import catalogue from '../guides/cubeItems.json';
import { itemIcon } from '../marketArt';
import { riftContent } from './riftContent.mjs';
import sigilIcons from './sigilIcons.json';
function sigilIcon(name) {
  const key = sigilIcons[name.split('·')[0].trim()];
  return key ? './sigil-art/' + key + '.webp' : undefined;
}
import LadderTooltip from '../LadderTooltip.vue';
import SlotPrice from '../SlotPrice.vue';
import EntryArt from '../guides/EntryArt.vue';
import { uniqueTooltip } from '../guides/uniqueTooltip';
import { quoteIsFresh } from './lootEstimate.mjs';
const props = defineProps({ sessions: Array, quotes: Object, date: String });
const tip = ref(null);
const sort = ref('recent');
const ascending = ref(false);
const columns = [
  ['name', 'Item', 'Предмет'],
  ['recent', 'Last pickup', 'Подобран'],
  ['unit', 'Unit price', 'За штуку'],
  ['count', 'Qty', 'Кол-во'],
  ['value', 'Total value', 'Стоимость'],
];
function sortColumn(key) {
  ascending.value = sort.value === key ? !ascending.value : key === 'name';
  sort.value = key;
}

function showTip(event, id) {
  const item = names.value.get(id);
  tip.value.show(
    event.currentTarget,
    uniqueTooltip(item, item?.base, id, item?.name || id, tr('Unique', 'Уникальный предмет')),
  );
}
function price(id) {
  const rate = props.quotes?.items?.[id]?.rate;
  return quoteIsFresh(props.date) && rate > 0 ? rate : null;
}

const expanded = ref([]);
try {
  const saved = JSON.parse(localStorage.getItem('rift-history-expanded'));
  if (Array.isArray(saved)) expanded.value = saved;
} catch {}
function toggleSection(id) {
  expanded.value = expanded.value.includes(id)
    ? expanded.value.filter((key) => key !== id)
    : [...expanded.value, id];
  localStorage.setItem('rift-history-expanded', JSON.stringify(expanded.value));
}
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
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds / 60) % 60;
  return [
    hours && hours + tr(' h', ' ч'),
    minutes && minutes + tr(' min', ' мин'),
    (seconds % 60 || (!minutes && !hours)) && (seconds % 60) + tr(' s', ' с'),
  ]
    .filter(Boolean)
    .join(' ');
}
const historicalMapNames = {
  'Утёс: Бледный': 'Pale Cliff',
  'Пустырь: Плавильный': 'Smelting Wasteland',
  'Шпиль: Железный': 'Iron Spire',
};
const mapLabel = (zone) => (locale.value === 'en' ? historicalMapNames[zone] : '') || zone;
const zoneFilter = ref('');
const contentFilter = ref('');
const contentOptions = computed(() =>
  [...new Set(periodRuns.value.map((r) => riftContent(r.pickups)).filter(Boolean))].sort(),
);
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
      (!contentFilter.value || riftContent(r.pickups) === contentFilter.value),
  ),
);
const summary = computed(() => {
  let seconds = 0,
    sigils = 0,
    core = 0,
    covered = 0;
  const items = new Map();
  const last = new Map();
  const sigilNames = new Map();
  for (const r of runs.value) {
    seconds += r.seconds;
    if (!r.pickups) continue;
    covered++;
    sigils += r.pickups.sigils;
    core += r.pickups.core;
    for (const [name, n] of Object.entries(r.pickups.sigilNames || {}))
      sigilNames.set(name, (sigilNames.get(name) || 0) + n);

    for (const [id, n] of Object.entries(r.pickups.items || {})) {
      items.set(id, (items.get(id) || 0) + n);
      last.set(id, Math.max(last.get(id) || 0, r.pickups.lastPickupAt?.[id] || r.at));
    }
  }
  return {
    last,
    sigilNames: [...sigilNames].sort((a, b) => b[1] - a[1]),
    seconds,
    sigils,
    core,
    covered,
    items: [...items].sort(([a, an], [b, bn]) => {
      const dir = ascending.value ? 1 : -1;
      let diff = 0;
      if (sort.value === 'name')
        diff = (names.value.get(a)?.name || a).localeCompare(
          names.value.get(b)?.name || b,
          locale.value,
        );
      if (sort.value === 'recent') diff = last.get(a) - last.get(b);
      if (sort.value === 'count') diff = an - bn;
      if (sort.value === 'value' || sort.value === 'unit') {
        const av = price(a),
          bv = price(b);
        if ((av === null) !== (bv === null)) return av === null ? 1 : -1;
        if (av !== null) diff = sort.value === 'unit' ? av - bv : av * an - bv * bn;
      }
      if (diff) return dir * diff;
      return last.get(b) - last.get(a) || a.localeCompare(b);
    }),
  };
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
    <LadderTooltip ref="tip" />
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
    <div class="content-filters">
      <label
        >{{ tr('Map', 'Карта') }}
        <SearchChoice
          v-model="zoneFilter"
          :label="tr('Map', 'Карта')"
          :options="[
            { value: '', label: tr('All maps', 'Все карты') },
            ...zones.map((z) => ({ value: z, label: mapLabel(z) })),
          ]"
      /></label>
      <label
        >{{ tr('Content', 'Контент') }}
        <SearchChoice
          v-model="contentFilter"
          :label="tr('Content', 'Контент')"
          :options="[
            { value: '', label: tr('All content', 'Весь контент') },
            ...contentOptions.map((value) => ({ value, label: value })),
          ]"
        />
      </label>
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
          <small>{{ tr('Recorded Rift visits', 'Заходы в разломы') }}</small><b>{{
            runs.length
          }}</b>
        </div>
        <div>
          <small>{{ tr('Total time in Rifts', 'Всего времени в разломах') }}</small><b>{{
            elapsed(summary.seconds)
          }}</b>
        </div>
        <div>
          <small>{{ tr('Average time per Rift visit', 'Среднее время за заход') }}</small><b>{{
            elapsed(summary.seconds / runs.length)
          }}</b>
        </div>
      </div>
      <details :open="expanded.includes('sigils')">
        <summary @click.prevent="toggleSection('sigils')">
          <img src="/sigil-art/plenty_1.webp" alt="" />{{
            tr('Sigil pickups', 'Подобранные сигилы')
          }}
          <b>{{ summary.covered ? summary.sigils + summary.core : '—' }}</b>
        </summary>
        <ul>
          <li v-for="[name, n] in summary.sigilNames" :key="name">
            <img v-if="sigilIcon(name)" :src="sigilIcon(name)" alt="" /><span>{{ name }}</span
            ><b>×{{ n }}</b>
          </li>
          <li v-if="summary.sigils > summary.sigilNames.reduce((sum, row) => sum + row[1], 0)">
            {{ tr('Unknown sigil type', 'Тип сигила неизвестен')
            }}<b
              >×{{ summary.sigils - summary.sigilNames.reduce((sum, row) => sum + row[1], 0) }}</b
            >
          </li>
          <li>
            <img src="/sigil-art/core.webp" alt="" />Core Sigil<b>{{
              summary.covered ? '×' + summary.core : '—'
            }}</b>
          </li>
        </ul>
      </details>
      <details :open="expanded.includes('reds')">
        <summary @click.prevent="toggleSection('reds')">
          <img src="/currency/core_ember.png" alt="" />{{
            tr('Red drops at map clear', 'Красный дроп при зачистке')
          }}
          <b>{{ redCounts.length ? redCounts.reduce((a, b) => a + b, 0) : '—' }}</b>
        </summary>
        <p>{{ tr('Map clear reports', 'Отчётов о зачистке') }} · {{ redCounts.length }}</p>
      </details>
      <details v-for="group in itemGroups" :key="group.id" :open="expanded.includes(group.id)">
        <summary @click.prevent="toggleSection(group.id)">
          <img
            :src="group.id === 'chase' ? './currency/rivenstone.png' : './currency/forgeheart.png'"
            alt=""
          />{{ group.label }} <b>{{ group.rows.reduce((s, i) => s + i[1], 0) }}</b>
        </summary>
        <table class="pickup-table">
          <colgroup>
            <col class="item-col" />
            <col class="time-col" />
            <col />
            <col class="count-col" />
            <col />
          </colgroup>
          <thead>
            <tr>
              <th
                v-for="[key, en, ru] in columns"
                :key="key"
                scope="col"
                :aria-sort="sort === key ? (ascending ? 'ascending' : 'descending') : undefined"
              >
                <button type="button" @click="sortColumn(key)">
                  {{ tr(en, ru) }}
                  <span aria-hidden="true">{{ sort === key ? (ascending ? '↑' : '↓') : '↕' }}</span>
                </button>
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="[id, n] in group.rows" :key="id">
              <td>
                <span
                  class="pickup-item"
                  tabindex="0"
                  @mouseenter="showTip($event, id)"
                  @focus="showTip($event, id)"
                  @mouseleave="tip.close()"
                  @blur="tip.close()"
                  ><EntryArt :entry="{ imageSrc: itemIcon(names.get(id)?.base, id) }" />{{
                    names.get(id)?.name || id
                  }}</span
                >
              </td>
              <td>
                <time>{{ endTime(summary.last.get(id)) }}</time>
              </td>
              <td><SlotPrice :riven="price(id)" /></td>
              <td>{{ n }}</td>
              <td><SlotPrice :riven="price(id) === null ? null : price(id) * n" /></td>
            </tr>
          </tbody>
        </table>
      </details>
      <details :open="expanded.includes('visits')">
        <summary @click.prevent="toggleSection('visits')">
          <img src="/ladder-art/rank.svg" alt="" />{{ tr('Visits', 'Посещения разломов') }}
          <b>{{ runs.length }}</b>
        </summary>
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
                  {{ mapLabel(r.pickups?.zone) || '—' }}
                  <small>{{
                    [
                      riftContent(r.pickups),
                      r.pickups?.sector,
                      r.pickups?.level && 'RL ' + r.pickups.level,
                      r.pickups?.quantity != null &&
                        '+' +
                          r.pickups.quantity +
                          '% ' +
                          tr('item quantity', 'количество предметов'),
                    ]
                      .filter(Boolean)
                      .join(' · ')
                  }}</small>
                  <details
                    v-if="
                      r.pickups?.sigilEffects ||
                      r.pickups?.corePressure ||
                      r.pickups?.atlasSpent != null
                    "
                  >
                    <summary>{{ tr('Run bonuses', 'Бонусы захода') }}</summary>
                    <p v-if="r.pickups.sigilEffects">Sigils — {{ r.pickups.sigilEffects }}</p>
                    <p v-if="r.pickups.corePressure">
                      Core — {{ tr('Pressure', 'Давление') }} {{ r.pickups.corePressure.pressure }},
                      Core-touched ×{{ r.pickups.corePressure.touched }}, Reds ×{{
                        r.pickups.corePressure.reds
                      }}
                    </p>
                    <p v-if="r.pickups.atlasSpent != null">
                      {{ tr('Atlas points spent', 'Потрачено очков Атласа') }} —
                      {{ r.pickups.atlasSpent }}
                    </p>
                  </details>
                </td>
                <td>{{ elapsed(r.seconds) }}</td>
                <td>{{ outcome(r.reason) }}</td>
                <td
                  :title="
                    Object.entries(r.pickups?.sigilNames || {})
                      .map(([name, n]) => name + ' ×' + n)
                      .join('\n')
                  "
                >
                  {{ r.pickups?.sigils ?? '—' }}
                </td>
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
  margin-top: 3px;
}
summary {
  cursor: pointer;
  color: #a6dacb;
}

.rows :is(th, td):nth-child(2) {
  width: 100%;
  text-align: start;
  overflow-wrap: anywhere;
}
.rows :is(th, td):not(:nth-child(2)) {
  white-space: nowrap;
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
summary {
  display: grid;
  grid-template-columns: 8px 18px minmax(0, 1fr) max-content;
  align-items: center;
  column-gap: 8px;
  min-height: 32px;
  box-sizing: border-box;
  list-style: none;
  padding: 4px 10px;
  background: #20333e;
}
summary::-webkit-details-marker {
  display: none;
}
summary::before {
  content: '';
  width: 6px;
  height: 6px;
  border: solid currentColor;
  border-width: 0 1.5px 1.5px 0;
  transform: rotate(-45deg);
}
details[open] > summary::before {
  transform: rotate(45deg);
}
summary:focus-visible {
  outline: 2px solid #80cbb8;
  outline-offset: -2px;
}
summary .section-icon {
  display: grid;
  place-items: center;
}
summary img,
.section-icon {
  width: 18px;
  height: 18px;
  object-fit: contain;
  vertical-align: middle;

  color: #e7c879;
}
summary b {
  font-variant-numeric: tabular-nums;
  color: #ebce93;
}
.content-filters {
  padding: 8px 10px;
  background: #16252e;
  align-items: end;
}
.rows td details summary {
  display: flex;
  min-height: 0;
  gap: 6px;
}
.pickup-table {
  width: 100%;
  table-layout: fixed;
  border-collapse: collapse;
  user-select: none;
  font-variant-numeric: tabular-nums;
}
.pickup-table .item-col {
  width: 42%;
}
.pickup-table .time-col {
  width: 21%;
}
.pickup-table .count-col {
  width: 9%;
}
.pickup-table thead {
  background: #304551;
  color: #dfebef;
}
.pickup-table th,
.pickup-table td {
  text-align: right;
  padding: 4px 10px;
  border-bottom: 1px solid #334752;
}
.pickup-table :is(td, th):nth-child(-n + 2) {
  text-align: left;
}
.pickup-table th {
  padding: 0;
}
.pickup-table th button {
  width: 100%;
  min-height: 32px;
  text-align: inherit;
  padding: 4px 10px;
  color: inherit;
  background: transparent;
  border: 0;
  cursor: pointer;
}
.pickup-table th button span {
  color: #8da2af;
}
.pickup-table th[aria-sort] button,
.pickup-table th button:hover {
  color: #a7e2d0;
  background: #27434a;
}
.pickup-table tbody tr {
  background: #182832;
}
.pickup-table tbody tr:nth-child(even) {
  background: #20323d;
}
.pickup-table tbody tr:is(:hover, :focus-within) {
  background: #2b404c;
}
.pickup-item {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: help;
  overflow-wrap: anywhere;
}
.pickup-item :deep(.entry-art) {
  width: 28px;
  height: 28px;
}
.pickup-table time {
  color: #b4c6ce;
}
@media (max-width: 700px) {
  .pickup-table :is(td, th button) {
    padding-inline: 4px;
  }
  .pickup-table .item-col {
    width: 34%;
  }
  .pickup-table .time-col {
    width: 21%;
  }
  .pickup-table .count-col {
    width: 10%;
  }
  .pickup-item {
    gap: 4px;
  }
}
</style>

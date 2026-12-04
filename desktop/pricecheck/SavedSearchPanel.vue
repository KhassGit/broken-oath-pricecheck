<script setup>
import { computed, nextTick, ref } from 'vue';
import { normalizeWikiSearch } from '../guides/catalog.mjs';
import { t, locale } from '../locale';
const props = defineProps({
  favoriteLabel: { type: String, default: undefined },
  removeLabel: { type: String, default: undefined },
  filteredFavorites: { type: Array, default: () => [] },
});
const emit = defineEmits(['open', 'remove']);
const query = defineModel('filter', { type: String, default: '' });
const section = defineModel('category', { type: [String, Number] });
const sections = [
  ['', 'Все разделы', 'tray.png'],
  ['search', 'Поиски', 'market-art/i_wpn_u_overclock_coil.webp'],
  ['market', 'Рынок', 'currency/gloomsilver.png'],
  ['guides', 'Вики', 'currency/forgeheart.png'],
  ['ladder', 'Ладдер', 'ladder-art/rank.svg'],
  ['hud', 'HUD', 'currency/gold.png'],
  ['home', 'Главная', 'tray.png'],
];
const searchInput = ref(null);
const sort = ref('date'),
  descending = ref(true);
const kind = (row) => row.entry.route?.section || 'search';
const label = (row) => t(sections.find(([id]) => id === kind(row))?.[1] || 'Поиски');
const name = (row) =>
  row.entry.title || row.entry.card?.title || row.baseName || t('Поиск предметов');
const terms = computed(() => normalizeWikiSearch(query.value).trim().split(/\s+/).filter(Boolean));
function matchedMods(row) {
  if (!terms.value.length || row.entry.route || !row.mods) return '';
  return row.mods
    .split(' · ')
    .filter((mod) => terms.value.some((term) => normalizeWikiSearch(mod).includes(term)))
    .join(' · ');
}
const matches = computed(() => {
  if (!terms.value.length) return props.filteredFavorites;
  return props.filteredFavorites.filter((row) => {
    const text = normalizeWikiSearch(
      [name(row), label(row), row.mods, row.baseName, ...(row.typeLabels || [])].join(' '),
    );
    return terms.value.every((term) => text.includes(term));
  });
});
async function removeFavorite(event, id) {
  const button = event.currentTarget;
  const row = button.closest('tr');
  const next = (row.nextElementSibling || row.previousElementSibling)?.querySelector('.remove');
  emit('remove', id);
  await nextTick();
  if (!button.isConnected) (next?.isConnected ? next : searchInput.value)?.focus();
}
function savedTime(row) {
  const value = row.entry.savedAt;
  if (typeof value !== 'number' && (typeof value !== 'string' || !value.trim())) return null;
  const numeric = Number(value);
  const time = new Date(Number.isFinite(numeric) ? numeric : value).getTime();
  return Number.isFinite(time) ? time : null;
}
const counts = computed(() => {
  const n = { '': matches.value.length };
  for (const row of matches.value) {
    const k = kind(row);
    n[k] = (n[k] || 0) + 1;
  }
  return n;
});
const rows = computed(() => {
  const data = matches.value.filter((row) => !section.value || section.value === kind(row));
  return data.sort((a, b) => {
    let cmp;
    if (sort.value === 'date') {
      const x = savedTime(a),
        y = savedTime(b);
      if (x == null || y == null) return Number(x == null) - Number(y == null);
      cmp = x - y;
    } else
      cmp = (sort.value === 'name' ? name(a) : label(a)).localeCompare(
        sort.value === 'name' ? name(b) : label(b),
        locale.value,
      );
    return descending.value ? -cmp : cmp;
  });
});
const columns = [
  ['name', 'Название'],
  ['section', 'Раздел'],
  ['date', 'Добавлено'],
];
function change(key) {
  descending.value = sort.value === key ? !descending.value : key === 'date';
  sort.value = key;
}
const date = computed(
  () => new Intl.DateTimeFormat(locale.value, { dateStyle: 'short', timeStyle: 'short' }),
);
</script>
<template>
  <section class="saved-list">
    <header>
      <h1><span aria-hidden="true">★</span> {{ favoriteLabel }}</h1>
      <input
        ref="searchInput"
        v-model="query"
        type="search"
        :placeholder="t('Найти в избранном')"
        :aria-label="t('Найти в избранном')"
      />
    </header>
    <div class="favorites-layout">
      <nav :aria-label="favoriteLabel">
        <button
          v-for="[id, title, icon] in sections"
          :key="id"
          :aria-pressed="section === id"
          @click="section = id"
        >
          <img :src="'./' + icon" alt="" /><span>{{ t(title) }}</span
          ><b>{{ counts[id] || 0 }}</b>
        </button>
      </nav>
      <div class="results">
        <table v-if="rows.length">
          <thead>
            <tr>
              <th
                v-for="[key, title] in columns"
                :key="key"
                scope="col"
                :aria-sort="sort === key ? (descending ? 'descending' : 'ascending') : 'none'"
              >
                <button @click="change(key)">
                  {{ t(title) }} {{ sort === key ? (descending ? '↓' : '↑') : '↕' }}
                </button>
              </th>
              <th :aria-label="removeLabel"></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="r in rows" :key="r.entry.id">
              <td>
                <button class="saved-open" @click="emit('open', r.entry)">
                  <img
                    :src="r.icon"
                    alt=""
                    @error.once="$event.target.src = './tray.png'"
                  /><span>{{ name(r) }}</span>
                </button>
                <small v-if="matchedMods(r)" class="matched-mods">{{ matchedMods(r) }}</small>
              </td>
              <td>{{ label(r) }}</td>
              <td>{{ savedTime(r) == null ? '—' : date.format(savedTime(r)) }}</td>
              <td>
                <button
                  class="remove"
                  :title="removeLabel"
                  :aria-label="removeLabel + ' · ' + name(r)"
                  @click="removeFavorite($event, r.entry.id)"
                >
                  ×
                </button>
              </td>
            </tr>
          </tbody>
        </table>
        <div v-else class="empty">
          <strong role="status">{{
            t(
              !filteredFavorites.length
                ? 'Пока нет избранного'
                : section && !query.trim()
                  ? 'В этом разделе пока нет избранного'
                  : 'Ничего не найдено',
            )
          }}</strong>
          <p v-if="!filteredFavorites.length">
            {{ t('Добавляйте записи звездой на нужной странице.') }}
          </p>
          <button
            v-if="section && matches.length"
            @click="
              section = '';
              searchInput.focus();
            "
          >
            {{ t('Все разделы') }} · {{ matches.length }}
          </button>
          <button
            v-else-if="filteredFavorites.length && (query || section)"
            @click="
              query = '';
              section = '';
              searchInput.focus();
            "
          >
            {{ t('Сбросить фильтры') }}
          </button>
        </div>
      </div>
    </div>
  </section>
</template>
<style scoped>
.saved-list {
  container: favorites / inline-size;
  flex: 1;
  min-height: 0;
  overflow: auto;
  padding: clamp(12px, 2vw, 24px);
  background: #18242e;
  color: #e2ebef;
}
.saved-list header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 16px;
}
.saved-list h1 {
  font-size: 21px;
  margin: 0;
}
.saved-list h1 span {
  color: #eabe72;
}
.saved-list input {
  width: min(100%, 290px);
  padding: 8px;
}
.favorites-layout {
  display: grid;
  grid-template-columns: clamp(155px, 19%, 215px) minmax(0, 1fr);
  align-items: start;
  gap: 12px;
}
.saved-list nav {
  display: grid;
  gap: 3px;
}
.saved-list button {
  cursor: pointer;
  color: inherit;
}
.saved-list nav button {
  display: flex;
  align-items: center;
  gap: 8px;
  background: #20313c;
  border: 1px solid transparent;
  text-align: left;
  padding: 8px;
  border-radius: 4px;
}
.saved-list nav button[aria-pressed='true'] {
  background: #29453f;
  border-color: #76aa9d;
}
.saved-list nav b {
  margin-left: auto;
  color: #edc681;
}
.saved-list nav img {
  width: 17px;
  height: 17px;
  object-fit: contain;
}
.results {
  min-width: 0;
  overflow-x: auto;
  background: #1a2a35;
  border: 1px solid #344956;
  border-radius: 6px;
}
.saved-list table {
  width: 100%;
  border-collapse: collapse;
}
.saved-list td,
.saved-list th {
  text-align: left;
  padding: 6px 8px;
  border-bottom: 1px solid #334754;
}
.saved-list th {
  background: #293e4b;
}
.saved-list th button,
.saved-open,
.remove {
  border: 0;
  background: transparent;
  padding: 4px;
}
.saved-list .remove {
  min-width: 28px;
  min-height: 28px;
}
.saved-open {
  display: flex;
  align-items: center;
  gap: 8px;
  text-align: left;
}
.matched-mods {
  display: block;
  margin-inline-start: 40px;
  overflow-wrap: anywhere;
  color: #b6c8d3;
}
.saved-open span {
  overflow-wrap: anywhere;
}
.saved-open img {
  flex-shrink: 0;
  width: 28px;
  height: 28px;
  object-fit: contain;
}
.saved-list tbody tr:nth-child(even) {
  background: #20323d;
}
.saved-list tbody tr:hover {
  background: #2b414c;
}
.saved-list td:nth-child(3) {
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
.empty {
  padding: 24px;
}
.empty button {
  margin-top: 8px;
}
.empty p {
  color: #b4c6cf;
  margin: 6px 0 0;
}
@container favorites (max-width: 640px) {
  .favorites-layout {
    grid-template-columns: 1fr;
  }
  .saved-list nav {
    display: flex;
    flex-wrap: wrap;
  }
  .saved-list nav button {
    padding: 5px;
  }
  .saved-list td,
  .saved-list th {
    padding: 4px;
  }
}
@container favorites (max-width: 440px) {
  .saved-list td:nth-child(3) {
    white-space: normal;
    width: 5.5em;
  }
}
</style>

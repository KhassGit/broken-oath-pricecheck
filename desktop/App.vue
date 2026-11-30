<script setup>
import ListingResults from './pricecheck/ListingResults.vue';
import ItemModifiers from './pricecheck/ItemModifiers.vue';
import StatGroupEditor from './pricecheck/StatGroupEditor.vue';
import { slotRules } from './pricecheck/slotRules.mjs';
import { useItemScope } from './pricecheck/useItemScope';
import { useOfferPrices } from './pricecheck/useOfferPrices';
import { useSavedSearches } from './pricecheck/useSavedSearches';
import SavedSearchPanel from './pricecheck/SavedSearchPanel.vue';
import SearchChoice from './SearchChoice.vue';

import { buildBoardQuery } from './pricecheck/boardQuery.mjs';
import {
  filterListings,
  ordinaryRarities,
  implicitKey,
  damageAverage,
  isDamageRange,
} from './pricecheck/listingFilters.mjs';
import { modifierScore } from './modifierSearch.mjs';

import PriceEquivalent from './PriceEquivalent.vue';
import { ref, shallowRef, computed, onMounted, reactive } from 'vue';
import './vendor/installed-theme.css';
import { itemIcon, coinName, coinIcon } from './marketArt';
import ItemTrend from './ItemTrend.vue';
import Settings from './Settings.vue';
import { locale, t, message } from './locale';
const windowLadder = () => window.oath.control('ladder');
const openMarket = () => window.oath.control('market');

const catalog = shallowRef({ bases: {}, uniques: {}, count: 0 }),
  item = shallowRef(null);
const status = ref(''),
  showPicker = ref(true),
  lookup = ref(''),
  rarity = ref(''),
  modQuery = ref(''),
  currency = ref('');
const mods = ref([]),
  more = reactive({ disabled: true });
const statGroups = ref([]);

const showConversions = ref(localStorage.getItem('price-conversions') === 'on');
function toggleConversions() {
  showConversions.value = !showConversions.value;
  localStorage.setItem('price-conversions', showConversions.value ? 'on' : 'off');
}

const wideSearch = ref(false);
const windowLayout = () => window.oath.control(wideSearch.value ? 'compact-search' : 'wide-search');
const expandSearch = () => window.oath.control('wide-search');

const startTrade = () => window.oath.control('trade-search');
const gamePreview = ref(false),
  gameName = ref(''),
  gameMods = ref(''),
  localConditions = ref(false);
function windowGameSearch() {
  window.oath.gameSearch({
    name: gameName.value.trim(),
    mods: gameMods.value.trim(),
    rarity: (exactUnique.value ? 'Unique' : searchRarity.value || '')
      .toLowerCase()
      .replace(/^(normal|non-unique)$/, ''),
  });
}
function previewGame(direct = false) {
  gameName.value = exactUnique.value
    ? catalog.value.uniques[item.value.uid]?.[0] || item.value.title
    : catalog.value.bases[searchBase.value] || '';
  const { terms, partial } = buildBoardQuery({
    mods: mods.value,
    enabledImplicits: enabledImplicits.value,
    slotFilter: slotFilter.value,
    defenceFilter: defenceFilter.value,
    levelMin: levelMin.value,
    levelMax: levelMax.value,
    currency: currency.value,
    searchRarity: searchRarity.value,
    selected: selected.value,
    statGroups: statGroups.value,
  });
  gameMods.value = terms.join(', ');
  localConditions.value = partial;
  gamePreview.value = true;
  status.value = '';
  if (
    direct === true &&
    (gameName.value || gameMods.value) &&
    gameMods.value.length <= 250 &&
    !partial
  )
    windowGameSearch();
}
const {
  searchBase,
  wideRows,
  slotFilter,
  defenceFilter,
  slotLabels,
  defenceOptions,
  eligibleBase,
  baseChoices,
  setBaseFilter,
  changeBase,
  requestRows,
  levelMin,
  levelMax,
  searchRarity,
  exactUnique,
  setExact,
} = useItemScope(catalog, item, currency);
const failedArt = ref('');
const artUrl = computed(() => itemIcon(item.value?.base, item.value?.uid));
const updateState = ref({ message: 'Проверить GitHub', action: 'check' });
function updateApp() {
  window.oath.control(updateState.value.action);
}
const choices = computed(() => {
  const q = lookup.value.trim().toLowerCase();
  if (!q) return [];
  const bases = Object.entries(catalog.value.bases).map(([base, name]) => ({
    base,
    uid: '',
    name,
  }));
  const uniques = Object.entries(catalog.value.uniques).map(([uid, [name, base]]) => ({
    base,
    uid,
    name,
  }));
  return [...uniques, ...bases]
    .filter((r) =>
      (r.name + ' ' + r.uid + ' ' + r.base + ' ' + (catalog.value.baseHints?.[r.base] || ''))
        .toLowerCase()
        .includes(q),
    )
    .slice(0, 50);
});
let pendingSearch = null;
const activeQuery = computed(
  () =>
    item.value && {
      base: item.value.base,
      uid: item.value.uid || '',
      searchBase: searchBase.value,
      ...(slotFilter.value ? { slotFilter: slotFilter.value } : {}),
      ...(defenceFilter.value ? { defenceFilter: defenceFilter.value } : {}),
      exact: exactUnique.value,
      rarity: searchRarity.value,
      currency: currency.value,
      min: levelMin.value,
      max: levelMax.value,
      ...(enabledImplicits.value.length ? { implicits: [...enabledImplicits.value] } : {}),
      mods: selected.value.map(({ label, ids, axes }) => ({ label, ids, axes })),
      groups: statGroups.value,
    },
);
const {
  favoriteLabel,
  emptyFavoriteLabel,
  removeLabel,
  favoritesOpen,
  favorites,
  favoriteUI,
  favoriteFilter,
  favoriteCategory,
  filteredFavorites,
  saveLabel,
  favoriteIds,
  searchId,
  toggleSearch,
  removeListing,
} = useSavedSearches(catalog, item, slotRules, searchBase, activeQuery);
function openFavorite(entry) {
  pendingSearch = { ...entry.query, card: entry.card };
  favoritesOpen.value = false;
  if (!pendingSearch.base) {
    startTrade();
    return;
  }
  window.oath.pick({ base: pendingSearch.base, uid: pendingSearch.uid, rarity: '' });
}
function restoreSearch(query) {
  enabledImplicits.value = [...(query.implicits || [])];
  slotFilter.value = query.slotFilter || '';
  defenceFilter.value = query.defenceFilter || '';
  changeBase(query.searchBase);
  exactUnique.value = query.exact;
  searchRarity.value = query.rarity;
  currency.value = query.currency;
  levelMin.value = query.min;
  levelMax.value = query.max;
  statGroups.value = JSON.parse(JSON.stringify(query.groups));

  for (const saved of query.mods) {
    const mod = mods.value.find((m) => m.label === saved.label);
    const axes = saved.axes.map((axis) => ({ ...axis }));
    if (mod) {
      mod.axes = axes;
      mod.ids = [...saved.ids];
    } else mods.value.push({ ...saved, axes, vals: [] });
  }
}
function pick(c) {
  window.oath.pick({ base: c.base, uid: c.uid, rarity: c.uid ? 'Unique' : rarity.value });
}

function receive(data) {
  if (data.kind === 'search-layout') {
    wideSearch.value = data.wide;
    document.title = data.wide ? t('Поиск предметов') + ' · Oath Pricecheck' : 'Oath Pricecheck';
    offersSection.value?.clearTip();
    return;
  }
  if (data.kind === 'listing-card') {
    offersSection.value?.receiveCard(data);
    return;
  }
  if (['item', 'scanning', 'search-rows'].includes(data.kind)) offersSection.value?.clearTip();
  if (data.kind === 'scanning') {
    item.value = null;
    mods.value = [];
    showPicker.value = false;
    status.value = 'Распознаю предмет…';
    return;
  }
  if (data.kind === 'update') {
    updateState.value = data;
    return;
  }
  if (data.kind === 'search-rows') {
    wideRows.value = data.rows;
    return;
  }
  if (data.kind === 'catalog') {
    catalog.value = data;
    wideRows.value = null;
    if (item.value && searchBase.value !== item.value.base) requestRows();
    return;
  }
  if (data.kind === 'game-search-result') {
    status.value = data.message;
    gamePreview.value = Boolean(data.message);
    return;
  }
  if (data.kind === 'status') {
    status.value = data.message;
    return;
  }
  if (data.kind === 'unreadable') {
    item.value = null;
    mods.value = [];
    showPicker.value = true;
    status.value = data.message;
    return;
  }
  if (data.kind !== 'item') return;
  const previous = data.background ? new Map(mods.value.map((m) => [m.label, m])) : new Map();
  if (
    !data.background &&
    pendingSearch?.card &&
    data.base === pendingSearch.base &&
    (data.uid || '') === pendingSearch.uid
  )
    data = { ...data, ...pendingSearch.card };
  item.value = data;
  mods.value = Object.entries(data.mods).map(([label, ids]) => {
    const vals = (data.rolls[label] || []).map(Number),
      old = previous.get(label);
    const count = isDamageRange(label) ? 1 : Math.max(1, vals.length, /\bY\b/.test(label) ? 2 : 1);
    return {
      label,
      ids,
      vals,
      side: data.sides?.[label],
      tier: data.tiers?.[label],
      axes:
        old?.axes ||
        Array.from({ length: count }, (_, i) => ({
          value: isDamageRange(label) ? damageAverage(vals) : (vals[i] ?? 0),
          max: undefined,
          disabled: true,
        })),
    };
  });
  if (!data.background) {
    statGroups.value = [];
    gamePreview.value = false;
    enabledImplicits.value = [];
    slotFilter.value = '';
    defenceFilter.value = '';
    searchBase.value = data.base;
    levelMin.value = '';
    levelMax.value = '';
    exactUnique.value = Boolean(data.uid);
    searchRarity.value = data.uid ? '' : data.rarity || '';
    if (!data.uid && data.source === 'ocr' && ['Magic', 'Rare'].includes(data.rarity))
      searchRarity.value = 'Non-unique';
    failedArt.value = '';
    more.disabled = data.source === 'ocr' || data.source === 'trade';
    modQuery.value = '';
    currency.value = '';
    lookup.value = '';
    showPicker.value = false;
    status.value = '';
    if (pendingSearch && data.base === pendingSearch.base && (data.uid || '') === pendingSearch.uid)
      restoreSearch(pendingSearch);
    pendingSearch = null;
  }
}
const visibleMods = computed(() =>
  mods.value
    .filter((m) =>
      modQuery.value
        ? modifierScore(m.label, modQuery.value) >= 0
        : !more.disabled || m.vals.length || m.axes.some((a) => !a.disabled),
    )
    .sort(
      (a, b) => Number(!!b.vals.length) - Number(!!a.vals.length) || a.label.localeCompare(b.label),
    ),
);
const enabledImplicits = ref([]);
const implicitRows = computed(() => {
  const lines = [
    ...(catalog.value.implicits?.[item.value?.base] || []),
    ...(item.value?.implicit || []),
  ];
  return [...new Map(lines.map((text) => [implicitKey(text), text])).entries()].filter(
    ([key]) => key,
  );
});
const matchingImplicitBases = computed(() => {
  if (!enabledImplicits.value.length) return null;
  return new Set(
    Object.entries(catalog.value.implicits || {})
      .filter(([, lines]) => {
        const keys = lines.map(implicitKey);
        return enabledImplicits.value.every((key) => keys.includes(key));
      })
      .map(([base]) => base),
  );
});

const selected = computed(() => mods.value.filter((m) => m.axes.some((a) => !a.disabled)));
const selectedCount = computed(() => selected.value.length + enabledImplicits.value.length);
const hits = computed(() =>
  filterListings(
    searchBase.value === item.value?.base ? item.value?.rows || [] : wideRows.value || [],
    {
      base: searchBase.value,
      uniqueId: exactUnique.value ? item.value?.uid : '',
      rarity: searchRarity.value,
      minLevel: levelMin.value,
      maxLevel: levelMax.value,
      modifiers: selected.value,
      groups: statGroups.value,
      baseFilters: catalog.value.baseFilters,
      implicitBases: matchingImplicitBases.value,
      eligibleBase,
    },
  ),
);
const fmt = (n) => Number(n.toFixed(2)).toLocaleString(locale.value);

const { coins, display, groups, countSeller } = useOfferPrices(hits, currency, catalog);
const currentBase = computed(() => catalog.value.bases[item.value?.base] || '');
const offersSection = ref(null),
  filterSection = ref(null);
function jump(section) {
  section?.scrollIntoView({ block: 'start' });
  section?.focus({ preventScroll: true });
}
function clearFilters() {
  enabledImplicits.value = [];
  statGroups.value = [];
  slotFilter.value = '';
  defenceFilter.value = '';
  searchBase.value = item.value?.base;
  levelMin.value = '';
  levelMax.value = '';
  currency.value = '';
  searchRarity.value = '';
  exactUnique.value = Boolean(item.value?.uid);
  for (const m of mods.value) for (const axis of m.axes) axis.disabled = true;
}

onMounted(() => {
  window.oath.listen(receive);
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !wideSearch.value) window.oath.control('hide');
  });
});
</script>
<template>
  <main class="shell" :class="{ wide: wideSearch }">
    <header class="aw-titlebar">
      <img
        title="Oath Pricecheck"
        src="/tray.png"
        width="18"
        height="18"
        alt="Oath Pricecheck"
      /><strong>Oath Pricecheck</strong><span class="realm">SC Trade</span
      ><button class="openmarket" :aria-label="t('Рынок')" :title="t('Рынок')" @click="openMarket">
        <span class="market-bars" aria-hidden="true"><i></i><i></i><i></i></span
        ><span class="nav-label">{{ t('Рынок') }}</span></button
      ><button
        :aria-label="t('Ладдер')"
        :title="t('Ладдер')"
        class="ladder-shortcut"
        @click="windowLadder"
      >
        <img src="/ladder-art/rank.svg" alt="" /><span class="nav-label">{{
          t('Ладдер')
        }}</span></button
      ><button
        class="favorite-trigger"
        :title="favoriteLabel"
        :aria-label="favoriteLabel"
        :aria-expanded="favoritesOpen"
        @click="favoritesOpen = !favoritesOpen"
      >
        ★</button
      ><Settings /><button class="aw-close" :title="t('Закрыть')" @click="windowClose">✕</button>
    </header>
    <SavedSearchPanel
      v-if="favoritesOpen"
      :count="favorites.length"
      :favorite-label="favoriteLabel"
      :favorite-u-i="favoriteUI"
      :filtered-favorites="filteredFavorites"
      :empty-favorite-label="emptyFavoriteLabel"
      :remove-label="removeLabel"
      v-model:filter="favoriteFilter"
      v-model:category="favoriteCategory"
      @open="openFavorite"
      @remove="removeListing"
    />
    <div class="itembar" :class="item?.rarity?.toLowerCase()">
      <div v-if="item" class="portrait">
        <img
          :title="item.title"
          v-if="artUrl && failedArt !== artUrl"
          :src="artUrl"
          :alt="item.title"
          referrerpolicy="no-referrer"
          @error="failedArt = artUrl"
        /><img title="Oath Pricecheck" v-else src="/tray.png" alt="" />
      </div>
      <div class="identity filter-name">
        <h1>
          {{ item?.source === 'trade' ? t('Поиск предметов') : item?.title || t('Проверка цены') }}
        </h1>
        <span>{{
          item
            ? [
                t(item.rarity),
                currentBase,
                item.family && !currentBase.includes(item.family) ? item.family : '',
                item.ilvl ? 'ilvl ' + item.ilvl : '',
                item.uid?.endsWith('_primal') ? 'Primal' : '',
              ]
                .filter(Boolean)
                .join(' · ')
            : t('Наведи на предмет в Broken Oath и нажми Ctrl+D')
        }}</span>
      </div>
      <button
        v-if="item"
        class="pickerBtn lot-star"
        :title="saveLabel"
        :aria-label="saveLabel"
        :aria-pressed="favoriteIds.has(searchId)"
        @click="toggleSearch"
      >
        {{ favoriteIds.has(searchId) ? '★' : '☆' }}</button><button
        class="pickerBtn"
        :title="t('Поиск предметов')"
        :aria-label="t('Поиск предметов')"
        @click="startTrade"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.7"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <circle cx="10.5" cy="10.5" r="6.5" />
          <path d="m16 16 4.5 4.5" />
        </svg></button
      ><button
        class="pickerBtn"
        :title="t('Выбрать предмет')"
        :aria-label="t('Выбрать предмет')"
        @click="showPicker = !showPicker"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.7"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="M4 8h15m-4-4 4 4-4 4M20 16H5m4-4-4 4 4 4" />
        </svg>
      </button>
    </div>
    <nav v-if="item" class="jumpbar">
      <button :aria-pressed="wideSearch" @click="windowLayout">
        {{ t(wideSearch ? 'Компактный вид' : 'Широкий поиск') }}</button><button
        @click="jump(filterSection)"
      >
        {{ t('Модификаторы') }}</button
      ><button @click="offersSection?.focusResults()">
        {{ t('Предложения') }} <b>{{ display.length }}</b> ↓</button
      ><button
        v-if="
          slotFilter ||
          defenceFilter ||
          statGroups.length ||
          searchBase !== item.base ||
          selectedCount ||
          currency ||
          levelMin ||
          levelMax ||
          searchRarity
        "
        @click="clearFilters"
      >
        {{ t('Сбросить фильтры') }}
      </button>
    </nav>
    <div class="search-workspace">
      <div class="scrollbody">
        <section v-if="item" class="quote-summary">
          <div v-if="display.length" class="offer-quote">
            <div class="offer-heading">{{ t('Цена за шт.') }}</div>
            <div class="offer-amount">
              <span v-for="([coin, amount], i) in Object.entries(display[0][4])" :key="coin"
                ><em v-if="i">+</em><b>{{ fmt(amount / display[0][7]) }}</b
                ><img v-if="coinIcon(coin)" :src="coinIcon(coin)" :alt="coinName(coin)" />{{
                  coinName(coin)
                }}</span
              >
            </div>
            <PriceEquivalent
              v-if="showConversions"
              :book="catalog.exchange || {}"
              :prices="display[0][4]"
              :count="display[0][7]"
            />
            <div class="offer-seller">
              {{ t('Продавец') }} <strong>{{ display[0][5] }}</strong>
            </div>
          </div>
          <details v-if="groups.length" :key="item" class="priceband">
            <summary>{{ t('Диапазоны цен по валютам') }}</summary>
            <ItemTrend
              v-if="item && searchBase === item.base && searchRarity !== 'Non-unique'"
              :item="item"
              :coin="currency || Object.keys(display[0]?.[4] || {})[0]"
              :rarity="searchRarity"
              :exact="exactUnique"
            />
            <div class="stats">
              <div class="sthead">
                <span>{{ t('Валюта') }}</span><span>{{ t('Лотов') }}</span
                ><span>{{ t('Мин.') }}</span
                ><span>{{ t('Медиана') }}</span
                ><span>{{ t('Макс.') }}</span>
              </div>
              <div v-for="g in groups" :key="g.c">
                <b
                  ><img
                    :title="coinName(g.c)"
                    v-if="coinIcon(g.c)"
                    class="coin"
                    :src="coinIcon(g.c)"
                    alt=""
                  />{{ coinName(g.c) }}</b
                ><span>{{ g.n }}</span
                ><span>{{ fmt(g.min) }}</span
                ><strong>{{ fmt(g.mid) }}</strong
                ><span>{{ fmt(g.max) }}</span>
              </div>
            </div>
          </details>
        </section>
        <div v-if="showPicker" class="picker">
          <div>
            <input
              v-model="lookup"
              :placeholder="t('Название, база или ID предмета')"
              :aria-label="t('Поиск предмета')"
            /><SearchChoice
              v-model="rarity"
              :options="[
                { value: '', label: t('Любая редкость') },
                ...['Non-unique', ...ordinaryRarities, 'Unique'].map((r) => ({
                  value: r,
                  label: t(r === 'Non-unique' ? 'Неуникальные' : r),
                })),
              ]"
            />
          </div>
          <ul v-if="lookup">
            <li v-for="c in choices" :key="c.uid + '|' + c.base">
              <button @click="pick(c)">
                {{ c.name }} <small>{{ catalog.baseHints?.[c.base] || c.uid || c.base }}</small>
              </button>
            </li>
            <li v-if="!choices.length">{{ t('Совпадений нет') }}</li>
          </ul>
        </div>
        <p v-if="status && !gamePreview" class="status">{{ message(status) }}</p>
        <div class="columns">
          <section v-if="item" class="left" ref="filterSection" tabindex="-1">
            <div v-if="item.uid" class="scope" :aria-label="t('Область поиска')">
              <button :aria-pressed="exactUnique" @click="setExact(true)">
                {{ t('Этот уник') }}</button><button
                :aria-pressed="!exactUnique"
                @click="setExact(false)"
              >
                {{ t('По базе') }} · {{ currentBase }}
              </button>
            </div>
            <div class="base-scope">
              <label
                >{{ t('Тип предмета')
                }}<SearchChoice
                  :model-value="slotFilter"
                  @update:model-value="(v) => setBaseFilter('slot', v)"
                  :options="[
                    { value: '', label: t('Все слоты') },
                    ...Object.entries(slotLabels).map(([value, key]) => ({ value, label: t(key) })),
                  ]" /></label
              ><label
                >{{ t('Защита базы')
                }}<SearchChoice
                  :model-value="defenceFilter"
                  @update:model-value="(v) => setBaseFilter('defence', v)"
                  :options="defenceOptions" /></label
              ><label
                >{{ t('База поиска') }}
                <SearchChoice
                  :model-value="searchBase"
                  @update:model-value="changeBase"
                  :options="[
                    { value: '', label: t('Любая база') },
                    ...baseChoices.map(([id, name]) => ({
                      value: id,
                      label: name,
                      detail: catalog.baseHints?.[id],
                    })),
                  ]" /></label
              ><label v-if="!exactUnique"
                >{{ t('Редкость') }}
                <SearchChoice
                  v-model="searchRarity"
                  @update:model-value="currency = ''"
                  :options="[
                    { value: '', label: t('Любая редкость') },
                    ...['Non-unique', ...ordinaryRarities, 'Unique'].map((r) => ({
                      value: r,
                      label: t(r === 'Non-unique' ? 'Неуникальные' : r),
                    })),
                  ]"
              /></label>
            </div>
            <div class="levelrange">
              <span>{{ t('Item level') }}</span><input
                type="number"
                min="1"
                v-model="levelMin"
                :placeholder="t('От')"
                :aria-label="t('Минимальный item level')"
              /><span>–</span
              ><input
                type="number"
                min="1"
                v-model="levelMax"
                :placeholder="t('До')"
                :aria-label="t('Максимальный item level')"
              />
            </div>
            <div class="mod-heading">
              <h2>
                {{ t('Модификаторы') }}
                <small v-if="selectedCount">{{ selectedCount }} {{ t('выбрано') }}</small>
              </h2>
            </div>

            <StatGroupEditor
              v-model="statGroups"
              :mods="mods"
              :item="item"
              :more="more"
              :catalog="catalog"
              :search-base="searchBase"
              :slot-filter="slotFilter"
              :defence-filter="defenceFilter"
              :eligible-base="eligibleBase"
              @expand="expandSearch"
            />

            <ItemModifiers
              :more="more"
              :visible-mods="visibleMods"
              :implicit-rows="implicitRows"
              v-model:implicits="enabledImplicits"
              v-model:query="modQuery"
              @expand="expandSearch"
            />
            <div class="mod-search-action">
              <button class="game-primary" @click="previewGame(true)">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  width="15"
                  height="15"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                >
                  <circle cx="10" cy="10" r="6" />
                  <path d="m15 15 6 6" /></svg
                >{{ t('Искать на рынке игры') }} <small class="beta-label">Beta</small>
              </button>
            </div>
            <div v-if="gamePreview" class="gamequery">
              <label>{{ t('Название или база') }}<input v-model="gameName" maxlength="250" /></label
              ><label>{{ t('Модификаторы') }}<input v-model="gameMods" maxlength="250" /></label
              ><small v-if="localConditions">{{
                t('Часть условий доступна только в оверлее')
              }}</small
              ><small :class="{ 'query-error': status }">{{
                t(status || 'Открой Market → Buy в игре')
              }}</small>
              <div>
                <button @click="gamePreview = false">{{ t('Закрыть') }}</button><button
                  :disabled="!(gameName.trim() || gameMods.trim())"
                  @click="windowGameSearch"
                >
                  {{ t('Искать в игре') }}
                </button>
              </div>
            </div>
          </section>
        </div>
      </div>
      <ListingResults
        v-if="item"
        ref="offersSection"
        :display="display"
        :selected-count="selectedCount"
        :coins="coins"
        :count-seller="countSeller"
        :show-conversions="showConversions"
        :catalog="catalog"
        :search-base="searchBase"
        :loading="searchBase !== item.base && !wideRows"
        v-model:currency="currency"
        @toggle-conversions="toggleConversions"
      />
    </div>
    <footer>
      <span
        ><b>●</b> {{ catalog.count.toLocaleString(locale) }} {{ t('лотов') }} ·
        {{ catalog.date?.slice(11, 16) || '…' }} UTC<span v-if="catalog.capped">
          · {{ t('лимит выдачи API') }}</span
        ></span
      ><button :disabled="!updateState.action" @click="updateApp">
        {{ message(updateState.message) }}
      </button>
    </footer>
  </main>
</template>
<script>
export default {
  methods: {
    windowHide() {
      window.oath.control('hide');
    },
    windowClose() {
      window.oath.control('close');
    },
  },
};
</script>

<style scoped src="./pricecheck/priceCheck.css"></style>

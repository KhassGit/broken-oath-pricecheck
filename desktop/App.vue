<script setup>
import SearchChoice from './SearchChoice.vue';
import { inSilver } from './exchange';
import { boardPhrase } from './boardPhrase.mjs';
import { matchesStatGroups } from './statGroups.mjs';
import { modifierScore } from './modifierSearch.mjs';
import ModFinder from './ModFinder.vue';
import PriceEquivalent from './PriceEquivalent.vue';
import { ref, shallowRef, computed, onMounted, reactive } from 'vue';
import './vendor/installed-theme.css';
import { itemIcon, coinName, coinIcon, currencyList } from './marketArt';
import ItemTrend from './ItemTrend.vue';
import Settings from './Settings.vue';
import { locale, t, message } from './locale';
const windowLadder = () => window.oath.control('ladder');
const openMarket = () => window.oath.control('market');
import Logical from './vendor/FilterBtnLogical.vue';
import Numeric from './vendor/FilterBtnNumeric.vue';
import ModifierText from './vendor/ItemModifierText.vue';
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
let nextGroup = 0;
const showConversions = ref(localStorage.getItem('price-conversions') === 'on');
function toggleConversions() {
  showConversions.value = !showConversions.value;
  localStorage.setItem('price-conversions', showConversions.value ? 'on' : 'off');
}
const expandedGroup = ref(0);
const wideSearch = ref(false);
const windowLayout = () => window.oath.control(wideSearch.value ? 'compact-search' : 'wide-search');
const expandSearch = () => window.oath.control('wide-search');
function addGroup(type = 'AND') {
  expandSearch();
  expandedGroup.value = nextGroup + 1;
  statGroups.value.push({ id: ++nextGroup, type, min: 1, max: '', query: '', rules: [] });
}
const slotRules = ['Affix', 'Prefix', 'Suffix'].map((name, slotIndex) => ({
  key: 'empty-' + name.toLowerCase(),
  label: 'Empty ' + name,
  side: 'Pseudo',
  ids: [],
  slotIndex,
  aliases: [
    'open ' + name,
    'free ' + name,
    ['свободные аффиксы', 'свободные префиксы', 'свободные суффиксы'][slotIndex],
  ],
}));
const finderOptions = computed(() =>
  mods.value
    .flatMap((m) => {
      const sides = new Map();
      for (const id of m.ids) {
        const side = id.includes('/unique:') ? 'Unique' : item.value?.modTypes?.[id] || 'Other';
        if (!sides.has(side)) sides.set(side, []);
        sides.get(side).push(id);
      }
      return [...sides].map(([side, ids]) => ({
        key: side + '|' + m.label,
        label: m.label,
        side,
        ids,
      }));
    })
    .concat(
      [
        {
          key: 'local-es-percent',
          label: 'X% increased Energy Shield (local defences)',
          side: 'Prefix',
          ids: ['defence_inc', 'riven95_defence_inc'],
          requiresDefence: 'EnergyShield',
          aliases: ['% ES', 'ES %', 'percent ES', 'процент ЕС', '% энерг щит'],
        },
      ],
      slotRules,
    )
    .sort((a, b) => a.label.localeCompare(b.label)),
);
const scopedTags = computed(() => {
  const tags = catalog.value.baseTags || {};
  if (searchBase.value) return [tags[searchBase.value] || []];
  if (slotFilter.value || defenceFilter.value)
    return Object.keys(tags)
      .filter(eligibleBase)
      .map((id) => tags[id]);
  return null;
});
function tierOptions(rule) {
  const ranges = new Map();
  for (const id of rule.ids) {
    const def = catalog.value.tierDefs?.[id];
    if (!def) continue;
    const [required, excluded, tiers] = def;
    if (
      scopedTags.value &&
      !scopedTags.value.some(
        (tags) =>
          (!required.length || required.some((t) => tags.includes(t))) &&
          !excluded.some((t) => tags.includes(t)),
      )
    )
      continue;
    tiers.forEach(([lo, hi], i) => {
      const rank = id.startsWith('riven95_') ? 0 : i + 1;
      const bounds = ranges.get(rank);
      ranges.set(rank, bounds ? [Math.min(lo, bounds[0]), Math.max(hi, bounds[1])] : [lo, hi]);
    });
  }
  if (typeof rule.tier === 'number' && !ranges.has(rule.tier)) ranges.set(rule.tier, null);
  return [
    { value: '', label: t('Любой тир') },
    ...[...ranges]
      .sort(([a], [b]) => a - b)
      .map(([value, bounds]) => ({
        value,
        label: 'T' + value + (value ? '+' : ''),
        detail: bounds ? '[' + bounds.map(fmt).join('–') + ']' : '',
        minimum: bounds?.[0],
      })),
  ];
}
function selectTier(rule, value) {
  const option = tierOptions(rule).find((o) => o.value === value);
  rule.tier = value;
  rule.min = option?.minimum ?? '';
}
function addRule(group, option) {
  group.rules.push({
    ...option,
    min: option.slotIndex == null ? '' : 1,
    max: '',
    weight: 1,
    tier: '',
  });
}
const groupHelp = {
  AND: 'Все выбранные моды',
  NOT: 'Исключить лоты с любым совпадением',
  IF: 'Если мод есть, он должен попасть в диапазон',
  COUNT: 'Количество совпавших модов',
  'WEIGHTED SUM': 'Сумма первых значений модов с учётом веса',
};
const startTrade = () => window.oath.control('trade-search');
const gamePreview = ref(false),
  gameName = ref(''),
  gameMods = ref(''),
  localConditions = ref(false);
const ordinaryRarities = ['Normal', 'Magic', 'Rare'];
function matchesRarity(actual, filter) {
  return filter === 'Non-unique' ? ordinaryRarities.includes(actual) : !filter || filter === actual;
}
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
  const terms = [];
  const availableLabels = mods.value.map((mod) => mod.label.toLowerCase());
  let partial = Boolean(
    enabledImplicits.value.length ||
    slotFilter.value ||
    defenceFilter.value ||
    levelMin.value ||
    levelMax.value ||
    currency.value ||
    ['Normal', 'Non-unique'].includes(searchRarity.value),
  );
  function term(label, min, max) {
    // A contiguous literal from the rendered stat survives substitution of X/Y.
    const parts = label
      .split(/\b[XY]\b|[,;]/)
      .map((s) => s.replace(/^[^a-z0-9]+|[^a-z0-9]+$/gi, '').trim())
      .filter((s) => /[a-z]{3}/i.test(s));
    let word = parts.sort((a, b) => b.length - a.length)[0]?.replace(/^to (?=.+ Resistance$)/i, '');
    const suggestion = boardPhrase(word, availableLabels);
    if (suggestion !== word) {
      word = suggestion;
      partial = true;
    }
    if (!word) {
      partial = true;
      return;
    }
    const hasMin = min != null && min !== '';
    const hasMax = max != null && max !== '';
    // MktRange112 uses "Life 40-60". Keep unsupported bounds in the overlay.
    const bounded =
      hasMin &&
      hasMax &&
      Number.isInteger(Number(min)) &&
      Number.isInteger(Number(max)) &&
      min >= 0 &&
      Number(max) >= Number(min);
    if ((hasMax && !bounded) || (hasMin && min < 0) || parts.length > 1) partial = true;
    if (bounded) terms.push(word + ' ' + min + '-' + max);
    else terms.push(!hasMin || min < 0 ? word : word + ' ' + min + '+');
  }
  for (const m of selected.value) {
    const axis = m.axes[0];
    if (isDamageRange(m.label) && m.axes.length === 1) {
      term(m.label, null, null);
      partial = true;
      continue;
    }
    term(m.label, axis.disabled ? null : axis.value, axis.disabled ? null : axis.max);
    if (m.axes.slice(1).some((a) => !a.disabled)) partial = true;
  }
  for (const g of statGroups.value) {
    if (g.type === 'AND')
      for (const r of g.rules) {
        if (!r.requiresDefence && r.slotIndex == null) term(r.label, r.min, r.max);
        partial = true;
      }
    else if (g.rules.length) partial = true;
  }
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
const searchBase = ref(''),
  wideRows = shallowRef(null);
function requestRows() {
  wideRows.value = null;
  window.oath.control('search-rows');
}
function changeBase(value) {
  searchBase.value = value;
  currency.value = '';
  if (value !== item.value?.base) {
    exactUnique.value = false;
    if (!wideRows.value) requestRows();
  }
}
const slotFilter = ref(''),
  defenceFilter = ref('');
const slotLabels = {
  Chest: 'Нагрудник',
  Helm: 'Шлем',
  Boots: 'Ботинки',
  Gloves: 'Перчатки',
  MainHand: 'Основная рука',
  OffHand: 'Вторая рука',
  Ring: 'Кольцо',
  Amulet: 'Амулет',
  Belt: 'Пояс',
  Idol: 'Идол',
  DwarvenRune: 'Дворфийская руна',
};
const defenceLabels = { Armour: 'Armour', Evasion: 'Evasion', EnergyShield: 'Energy Shield (ES)' };
function eligibleBase(id) {
  if (!slotFilter.value && !defenceFilter.value) return true;
  const [slot, defences] = catalog.value.baseFilters?.[id] || ['', []];
  return (
    (!slotFilter.value || slot === slotFilter.value) &&
    (!defenceFilter.value ||
      (defenceFilter.value.startsWith('=')
        ? defences.join('/') === defenceFilter.value.slice(1)
        : defences.includes(defenceFilter.value)))
  );
}
const defenceOptions = computed(() => {
  const profiles = Object.values(catalog.value.baseFilters || {})
    .filter(([slot]) => !slotFilter.value || slot === slotFilter.value)
    .map(([, d]) => d);
  const types = [...new Set(profiles.flat())];
  const exact = [...new Set(profiles.filter((d) => d.length).map((d) => d.join('/')))];
  return [
    { value: '', label: t('Любая защита') },
    ...types.map((k) => ({ value: k, label: defenceLabels[k], detail: t('Включая гибриды') })),
    ...exact.map((k) => ({
      value: '=' + k,
      label: k
        .split('/')
        .map((v) => defenceLabels[v])
        .join(' + '),
      detail: t('Точный профиль'),
    })),
  ];
});
function setBaseFilter(field, value) {
  if (field === 'slot') slotFilter.value = value;
  else defenceFilter.value = value;
  if (!defenceOptions.value.some((o) => o.value === defenceFilter.value)) defenceFilter.value = '';
  changeBase('');
  exactUnique.value = false;
}
const baseChoices = computed(() =>
  Object.entries(catalog.value.bases)
    .filter(([id]) => eligibleBase(id))
    .sort((a, b) => a[1].localeCompare(b[1])),
);
const failedArt = ref('');
const artUrl = computed(() => itemIcon(item.value?.base, item.value?.uid));
const updateState = ref({ message: 'Проверить GitHub', action: 'check' });
function updateApp() {
  window.oath.control(updateState.value.action);
}
const levelMin = ref(''),
  levelMax = ref('');

const searchRarity = ref(''),
  exactUnique = ref(false);
function setExact(value) {
  exactUnique.value = value;
  if (value) changeBase(item.value.base);
  currency.value = '';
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
const favoriteWords = {
  ru: ['Избранное', 'Пока нет сохранённых поисков', 'Удалить из избранного'],
  en: ['Favorites', 'No saved searches yet', 'Remove favorite'],
  zh: ['收藏', '暂无收藏', '移除收藏'],
  ko: ['즐겨찾기', '저장한 검색이 없습니다', '즐겨찾기 삭제'],
};
const favoriteText = computed(() => favoriteWords[locale.value.split('-')[0]] || favoriteWords.en);
const favoriteLabel = computed(() => favoriteText.value[0]),
  emptyFavoriteLabel = computed(() => favoriteText.value[1]),
  removeLabel = computed(() => favoriteText.value[2]);
const favoritesOpen = ref(false);
const favoritesKey = 'favorite-listings-v1';
let initialFavorites = [];
try {
  const stored = JSON.parse(localStorage.getItem(favoritesKey) || '[]');
  if (Array.isArray(stored)) initialFavorites = stored;
} catch {}
function cleanFavoriteTitle(title) {
  return (title || '').replace(/^(?:Buy\s+)+/i, '').trim();
}
for (const entry of initialFavorites) {
  if (Array.isArray(entry.query?.empty)) {
    const q = entry.query;
    const rules = slotRules
      .filter((r) => Number(q.empty[r.slotIndex]) > 0)
      .map((r) => ({ ...r, min: Number(q.empty[r.slotIndex]), max: '', weight: 1, tier: '' }));
    if (rules.length)
      q.groups.push({
        id: 1 + Math.max(0, ...q.groups.map((g) => g.id)),
        type: 'AND',
        min: 1,
        max: '',
        query: '',
        rules,
      });
    delete q.empty;
  }
  entry.title = cleanFavoriteTitle(entry.title);
  if (entry.card) {
    entry.card.title = cleanFavoriteTitle(entry.card.title);
    entry.id = JSON.stringify([entry.card.title, entry.query]);
  }
}
const favoriteFilter = ref(''),
  favoriteCategory = ref('');
const favoriteUI = computed(
  () =>
    ({
      en: [
        'Search names or modifiers',
        'All categories',
        'Uniques',
        'Runes',
        'Idols',
        'Equipment & other',
        'Any base',
        'No matching searches',
      ],
      ru: [
        'Название или модификатор',
        'Все категории',
        'Уники',
        'Руны',
        'Идолы',
        'Шмот и прочее',
        'Любая база',
        'Совпадений нет',
      ],
      zh: [
        '搜索名称或词缀',
        '所有类别',
        '传奇',
        '符文',
        '神像',
        '装备及其他',
        '任意基底',
        '没有匹配的搜索',
      ],
      ko: [
        '이름 또는 속성 검색',
        '모든 분류',
        '고유',
        '룬',
        '우상',
        '장비 및 기타',
        '모든 베이스',
        '검색 결과 없음',
      ],
    })[locale.value.split('-')[0]] || [
      'Search names or modifiers',
      'All categories',
      'Uniques',
      'Runes',
      'Idols',
      'Equipment & other',
      'Any base',
      'No matching searches',
    ],
);
function favoriteView(entry) {
  const q = entry.query,
    base = q.searchBase || q.base || '',
    uid = q.exact ? q.uid || '' : '';
  const baseName = catalog.value.bases[base] || base;
  const category = uid
    ? 2
    : /rune/i.test(baseName + ' ' + base)
      ? 3
      : /idol/i.test(baseName + ' ' + base)
        ? 4
        : base
          ? 5
          : 6;
  const mods = [...q.mods, ...q.groups.flatMap((g) => g.rules || [])]
    .map((m) => m.label)
    .filter(Boolean)
    .join(' · ');
  return { entry, category, mods, baseName, icon: itemIcon(base, uid) || './tray.png' };
}
const filteredFavorites = computed(() => {
  const words = favoriteFilter.value.toLowerCase().trim().split(/\s+/);
  return favorites.value
    .map(favoriteView)
    .filter(
      (v) =>
        (!favoriteCategory.value || favoriteCategory.value === v.category) &&
        words.every((w) => [v.entry.title, v.baseName, v.mods].join(' ').toLowerCase().includes(w)),
    );
});
const favorites = ref(initialFavorites);
const favoriteIds = computed(() => new Set(favorites.value.map((entry) => entry.id)));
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
const searchId = computed(() => JSON.stringify([item.value?.title, activeQuery.value]));
const saveLabel = computed(() =>
  favoriteIds.value.has(searchId.value)
    ? removeLabel.value
    : { ru: 'Сохранить поиск', zh: '保存搜索', ko: '검색 저장' }[locale.value.split('-')[0]] ||
      'Save search',
);
function toggleSearch() {
  const id = searchId.value;
  if (favoriteIds.value.has(id)) {
    removeListing(id);
    return;
  }
  const { title, source, rarity, ilvl, mods, rolls, sides, tiers, family, implicit } = item.value;
  const entry = {
    id,
    title:
      source === 'trade' ? catalog.value.bases[searchBase.value] || t('Поиск предметов') : title,
    query: activeQuery.value,
    card: { title, source, rarity, ilvl, mods, rolls, sides, tiers, family, implicit },
  };
  favorites.value.unshift(JSON.parse(JSON.stringify(entry)));
  localStorage.setItem(favoritesKey, JSON.stringify(favorites.value));
}
function removeListing(id) {
  favorites.value = favorites.value.filter((entry) => entry.id !== id);
  localStorage.setItem(favoritesKey, JSON.stringify(favorites.value));
}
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
  nextGroup = Math.max(nextGroup, ...statGroups.value.map((g) => g.id));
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
const lotTip = shallowRef(null);
let tipTimer;
function holdTip() {
  clearTimeout(tipTimer);
}
function leaveTip() {
  holdTip();
  tipTimer = setTimeout(() => (lotTip.value = null), 240);
}
function inspectLot(row, event) {
  holdTip();
  const id = row[9]?.[0];
  if (id == null) {
    lotTip.value = null;
    return;
  }
  const rect = event.currentTarget.getBoundingClientRect();
  const above = rect.top > innerHeight - rect.bottom;
  const style = {
    left: Math.max(12, rect.left) + 'px',
    right: Math.max(12, innerWidth - rect.right) + 'px',
    maxHeight: Math.max(60, (above ? rect.top : innerHeight - rect.bottom) - 12) + 'px',
    ...(above ? { bottom: innerHeight - rect.top + 2 + 'px' } : { top: rect.bottom + 2 + 'px' }),
  };
  lotTip.value = { id, row, style };
  window.oath.listingCard(id);
}
function receive(data) {
  if (data.kind === 'search-layout') {
    wideSearch.value = data.wide;
    document.title = data.wide ? t('Поиск предметов') + ' · Oath Pricecheck' : 'Oath Pricecheck';
    lotTip.value = null;
    return;
  }
  if (data.kind === 'listing-card') {
    if (lotTip.value?.id === data.id)
      lotTip.value = data.card ? { ...lotTip.value, card: data.card } : null;
    return;
  }
  if (['item', 'scanning', 'search-rows'].includes(data.kind)) lotTip.value = null;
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
function implicitKey(line) {
  return line
    .toLowerCase()
    .replace(/\s*[·•]\s*(adds|multiplies)\s*$/i, '')
    .replace(/^[\s•♦◆]+/, '')
    .replace(/\s+/g, ' ')
    .trim();
}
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
function toggleImplicit(key) {
  enabledImplicits.value = enabledImplicits.value.includes(key)
    ? enabledImplicits.value.filter((k) => k !== key)
    : [...enabledImplicits.value, key];
}
const selected = computed(() => mods.value.filter((m) => m.axes.some((a) => !a.disabled)));
const selectedCount = computed(() => selected.value.length + enabledImplicits.value.length);
const hits = computed(() =>
  (searchBase.value === item.value?.base ? item.value?.rows || [] : wideRows.value || []).filter(
    (r) =>
      (!matchingImplicitBases.value || matchingImplicitBases.value.has(r[0])) &&
      eligibleBase(r[0]) &&
      (exactUnique.value || !searchBase.value || r[0] === searchBase.value) &&
      (levelMin.value === '' || r[6] >= levelMin.value) &&
      (levelMax.value === '' || r[6] <= levelMax.value) &&
      (exactUnique.value ? r[1] === item.value.uid : matchesRarity(r[2], searchRarity.value)) &&
      matchesStatGroups(
        r[3],
        statGroups.value,
        r[10],
        catalog.value.baseFilters?.[r[0]]?.[1],
        r[8],
      ) &&
      selected.value.every((m) => m.ids.some((id) => r[3][id] && filterRolls(m, r[3][id]))),
  ),
);
const coins = computed(() => currencyList(hits.value.flatMap((r) => Object.keys(r[4]))));
const priceGroup = (r) => Object.keys(r[4]).sort().join('+');
function silver(r) {
  return inSilver(r[4], r[7], catalog.value.exchange) ?? Infinity;
}
const display = computed(() =>
  hits.value
    .filter((r) => !currency.value || r[4][currency.value] != null)
    .slice()
    .sort(
      (a, b) =>
        silver(a) - silver(b) ||
        Number(!!a[4].rivenstone) - Number(!!b[4].rivenstone) ||
        priceGroup(a).localeCompare(priceGroup(b)) ||
        Object.values(a[4])[0] / a[7] - Object.values(b[4])[0] / b[7],
    ),
);
const fmt = (n) => Number(n.toFixed(2)).toLocaleString(locale.value);
const groups = computed(() => {
  const g = {};
  for (const r of display.value) {
    const entries = Object.entries(r[4]);
    if (entries.length !== 1) continue;
    const [c, n] = entries[0];
    (g[c] ??= []).push(n / r[7]);
  }
  return Object.entries(g)
    .sort((a, b) => b[1].length - a[1].length)
    .map(([c, a]) => {
      a.sort((i, j) => i - j);
      const i = Math.floor(a.length / 2);
      return {
        c,
        min: a[0],
        max: a[a.length - 1],
        mid: a.length % 2 ? a[i] : (a[i - 1] + a[i]) / 2,
        n: a.length,
      };
    });
});
const countSeller = computed(() => new Set(display.value.map((r) => r[5])).size);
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
function isDamageRange(label) {
  return /\bAdds X to Y .*Damage\b/i.test(label);
}
function damageAverage(values) {
  return values.length >= 2 ? (Number(values[0]) + Number(values[1])) / 2 : undefined;
}
function filterRolls(mod, values) {
  const rolls =
    isDamageRange(mod.label) && mod.axes.length === 1 ? [damageAverage(values)] : values;
  return mod.axes.every(
    (axis, i) =>
      axis.disabled ||
      (rolls[i] != null &&
        (axis.value == null || rolls[i] >= axis.value) &&
        (axis.max == null || rolls[i] <= axis.max)),
  );
}
function toggle(m) {
  const enabled = m.axes.some((a) => !a.disabled);
  for (const a of m.axes) a.disabled = enabled;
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
    <section v-if="favoritesOpen" class="saved-list">
      <strong>{{ favoriteLabel }} · {{ favorites.length }}</strong>
      <div v-if="favorites.length" class="saved-filters">
        <input
          type="search"
          v-model="favoriteFilter"
          :placeholder="favoriteUI[0]"
          :aria-label="favoriteUI[0]"
        /><SearchChoice
          v-model="favoriteCategory"
          :label="favoriteUI[1]"
          :options="[
            { value: '', label: favoriteUI[1] },
            ...[2, 3, 4, 5, 6].map((n) => ({ value: n, label: favoriteUI[n] })),
          ]"
        />
      </div>
      <p v-if="!filteredFavorites.length">
        {{ favorites.length ? favoriteUI[7] : emptyFavoriteLabel }}
      </p>
      <div v-for="v in filteredFavorites" :key="v.entry.id" class="saved-row">
        <button class="saved-open" @click="openFavorite(v.entry)">
          <img :src="v.icon" alt="" @error.once="$event.target.src = './tray.png'" /><span
            ><b>{{ v.entry.title || v.baseName }}</b
            ><small>{{ v.mods || v.baseName || favoriteUI[v.category] }}</small></span
          ></button
        ><button :aria-label="removeLabel" :title="removeLabel" @click="removeListing(v.entry.id)">
          ×
        </button>
      </div>
    </section>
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
      ><button @click="jump(offersSection)">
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

            <div class="stat-builder">
              <div class="mod-actions">
                <Logical :filter="more" text="more" /><SearchChoice
                  class="addgroup"
                  :label="t('Группа модов')"
                  :placeholder="'＋ ' + t('Группа модов')"
                  :options="
                    Object.keys(groupHelp).map((value) => ({
                      value,
                      label: value,
                      detail: t(groupHelp[value]),
                    }))
                  "
                  @update:model-value="addGroup"
                />
              </div>
              <section class="statgroup" v-for="(g, index) in statGroups" :key="g.id">
                <header>
                  <button
                    class="foldgroup"
                    :aria-expanded="expandedGroup === g.id"
                    @click="expandedGroup = expandedGroup === g.id ? 0 : g.id"
                  >
                    {{ expandedGroup === g.id ? '▾' : '▸' }} {{ t('Группа модов') }}
                    {{ index + 1 }} · {{ g.rules.length }}</button
                  ><SearchChoice
                    v-model="g.type"
                    :label="t('Условие')"
                    :options="[...Object.keys(groupHelp).map((value) => ({ value, label: value }))]"
                  /><button
                    :aria-label="t('Удалить')"
                    :title="t('Удалить')"
                    @click="statGroups.splice(index, 1)"
                  >
                    ×
                  </button>
                </header>
                <template v-if="expandedGroup === g.id"
                  ><small>{{ t(groupHelp[g.type]) }}</small>
                  <div
                    v-if="['COUNT', 'WEIGHTED SUM'].includes(g.type)"
                    class="rule-fields group-range"
                  >
                    <label
                      >{{ t('От')
                      }}<input
                        type="number"
                        :min="g.type === 'COUNT' ? 0 : undefined"
                        :step="g.type === 'COUNT' ? 1 : 'any'"
                        v-model.number="g.min"
                        placeholder="—" /></label
                    ><label
                      >{{ t('До')
                      }}<input
                        type="number"
                        :min="g.type === 'COUNT' ? 0 : undefined"
                        :step="g.type === 'COUNT' ? 1 : 'any'"
                        v-model.number="g.max"
                        placeholder="—"
                    /></label>
                  </div>
                  <div class="statrule" v-for="(r, i) in g.rules" :key="r.key">
                    <div class="rule-name">
                      <small>{{ t(r.side) }}</small><strong>{{ r.label }}</strong
                      ><button :aria-label="t('Удалить')" @click="g.rules.splice(i, 1)">×</button>
                    </div>
                    <div class="rule-fields">
                      <label v-if="tierOptions(r).length > 1"
                        >{{ t('Тир')
                        }}<SearchChoice
                          :model-value="r.tier ?? ''"
                          @update:model-value="(v) => selectTier(r, v)"
                          :label="t('Тир')"
                          :options="tierOptions(r)" /></label
                      ><label v-if="g.type === 'WEIGHTED SUM'"
                        >{{ t('Вес')
                        }}<input type="number" step="any" v-model.number="r.weight" /></label
                      ><template v-else
                        ><label
                          >{{ t('От')
                          }}<input
                            type="number"
                            step="any"
                            v-model.number="r.min"
                            placeholder="—" /></label
                        ><label
                          >{{ t('До')
                          }}<input
                            type="number"
                            step="any"
                            v-model.number="r.max"
                            placeholder="—" /></label
                      ></template>
                    </div>
                  </div>
                  <ModFinder
                    @focusin="expandSearch"
                    :options="finderOptions"
                    :rules="g.rules"
                    @pick="addRule(g, $event)"
                  />
                </template>
              </section>
            </div>

            <input
              v-if="!more.disabled"
              class="search"
              @focus="expandSearch"
              v-model="modQuery"
              :placeholder="t('Найти мод')"
            />
            <div
              v-for="[key, line] in implicitRows"
              :key="'implicit:' + key"
              class="mod implicit-mod"
              :class="{ on: enabledImplicits.includes(key) }"
            >
              <button
                class="check"
                role="checkbox"
                :aria-checked="enabledImplicits.includes(key)"
                @click="toggleImplicit(key)"
              >
                <i>{{ enabledImplicits.includes(key) ? '✓' : '' }}</i><span>{{
                  line.replace(/^[\s•♦◆·]+/, '')
                }}</span
                ><small class="affixside">{{ t('IMPLICIT') }}</small>
              </button>
            </div>
            <div
              v-for="m in visibleMods"
              :key="m.label"
              class="mod"
              :class="{ on: m.axes.some((a) => !a.disabled) }"
            >
              <button
                class="check"
                role="checkbox"
                :aria-checked="m.axes.some((a) => !a.disabled)"
                :aria-label="m.label"
                @click="toggle(m)"
              >
                <i>{{ m.axes.some((a) => !a.disabled) ? '✓' : '' }}</i><span
                  ><ModifierText
                    :text="
                      m.label.replace(/\bX\b/g, '#').replace(/\bY\b/g, String(m.vals[1] ?? 'Y'))
                    "
                    :roll="m.vals[0]" /></span
                ><small v-if="m.side" class="affixside">{{ t(m.side) }}</small
                ><small v-if="m.tier" class="rolltier" :title="m.tier[1]">{{ m.tier[0] }}</small>
              </button>
              <div
                class="ranges"
                :title="isDamageRange(m.label) ? t('Average hit damage') : undefined"
              >
                <Numeric v-for="(axis, i) in m.axes" :key="i" :filter="axis" name="" />
              </div>
            </div>
            <p v-if="item && !visibleMods.length && !implicitRows.length" class="empty">
              {{ t('Нет распознанных строк для фильтрации. Можно выбрать мод вручную.') }}
            </p>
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
      <section v-if="item" class="listings" ref="offersSection" tabindex="-1">
        <h2 aria-live="polite">
          {{ t('Предложения') }} <span>{{ display.length }}</span><small v-if="selectedCount"
            >{{ t('По выбранным модам') }} · {{ selectedCount }}</small
          >
        </h2>

        <div class="marketbar">
          <button
            class="fx-toggle"
            :title="t('Пересчёт валют')"
            :aria-label="t('Пересчёт валют')"
            :aria-pressed="showConversions"
            @click="toggleConversions"
          >
            <svg
              aria-hidden="true"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="1.7"
            >
              <path d="M3 8h16l-4-4m6 12H5l4 4" />
            </svg></button
          ><SearchChoice
            v-model="currency"
            :options="
              ['', ...coins].map((id) => ({
                value: id,
                label: id ? coinName(id) : t('Все валюты'),
                icon: coinIcon(id),
              }))
            "
          /><small>{{ t('Продавцов') }} {{ countSeller }}</small>
        </div>

        <small v-if="display.length && showConversions"
          >1 Rivenstone = 60 Gloomsilver
          <template v-if="catalog.exchange?.rivenstone?.rate"
            >· {{ t('По рынку') }} ≈ {{ fmt(catalog.exchange.rivenstone.rate) }}</template
          ></small
        >
        <table class="table-stripped" v-if="display.length">
          <thead>
            <tr>
              <th class="aw-heading">
                <div>{{ t('Цена за шт.') }} ↑</div>
              </th>
              <th>{{ t('Продавец') }}</th>
              <th>ilvl</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="(r, i) in display.slice(0, 250)"
              :key="r[9]?.[0] ?? i"
              tabindex="0"
              @mouseenter="inspectLot(r, $event)"
              @mouseleave="leaveTip"
              @focus="inspectLot(r, $event)"
              @blur="leaveTip"
              @keydown.esc.stop="lotTip = null"
            >
              <td>
                <template v-for="([c, n], j) in Object.entries(r[4])" :key="c"
                  ><span v-if="j"> + </span
                  ><span class="ask-price" :title="coinName(c)"
                    ><img
                      v-if="coinIcon(c)"
                      class="coin"
                      :src="coinIcon(c)"
                      :alt="coinName(c)"
                    /><b>{{ fmt(n / r[7]) }}</b
                    ><span class="currency-name">{{ coinName(c) }}</span></span
                  ></template
                ><PriceEquivalent
                  v-if="showConversions"
                  :book="catalog.exchange || {}"
                  :prices="r[4]"
                  :count="r[7]"
                />
              </td>
              <td>
                {{ r[5] }}<small v-if="!searchBase">{{ catalog.bases[r[0]] || r[0] }}</small>
              </td>
              <td>{{ r[6] }}</td>
            </tr>
          </tbody>
        </table>
        <Teleport to="body"
          ><aside
            v-if="lotTip?.card"
            class="listing-card"
            role="tooltip"
            tabindex="0"
            :style="lotTip.style"
            @mouseenter="holdTip"
            @mouseleave="leaveTip"
            @focus="holdTip"
            @blur="leaveTip"
            @keydown.esc.stop="lotTip = null"
          >
            <header>
              <img :src="itemIcon(lotTip.row[0], lotTip.row[1]) || './tray.png'" alt="" />
              <div>
                <strong>{{
                  lotTip.card.title ||
                  catalog.uniques[lotTip.row[1]]?.[0] ||
                  catalog.bases[lotTip.row[0]] ||
                  lotTip.row[0]
                }}</strong><small
                  >{{ t(lotTip.row[2]) }} · {{ catalog.bases[lotTip.row[0]] || lotTip.row[0] }} ·
                  ilvl {{ lotTip.card.level }}</small
                >
              </div>
            </header>
            <div v-for="line in catalog.implicits?.[lotTip.row[0]]" class="lot-implicit">
              {{ line }}
            </div>
            <div v-for="(mod, n) in lotTip.card.mods" :key="n" class="lot-affix">
              {{ mod.text }}<b>{{ mod.rank }}</b>
            </div>
            <footer>{{ t('Продавец') }} · {{ lotTip.card.seller }}</footer>
          </aside></Teleport
        >
        <p v-if="item && searchBase !== item.base && !wideRows" class="empty">
          {{ t('Загрузка…') }}
        </p>
        <p v-else-if="item && !display.length" class="empty">
          {{ t('В полученном снимке нет совпадений.') }}
          <span v-if="catalog.capped">{{ t('Лимит API') }}</span>
        </p>
      </section>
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

<style scoped>
.rolltier {
  margin-left: auto;
  color: #e4bd78;
  font-variant-numeric: tabular-nums;
  font-weight: 700;
}
.group-range {
  max-width: 20rem;
}
.group-range input:focus-visible {
  outline: 2px solid #99d4c3;
  outline-offset: 1px;
}
</style>

<style scoped>
.craftslots {
  margin: 6px 0;
  color: #d2dce4;
  border: 1px solid #374555;
  border-radius: 7px;
  background: #1a232f;
}
.craftslots summary {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 30px;
  padding: 0 10px;
  font-weight: 600;
  cursor: pointer;
  user-select: none;
  list-style: none;
}
.craftslots summary::-webkit-details-marker {
  display: none;
}
.disclosure {
  font: 20px/1 sans-serif;
  color: #9cafbd;
}
.craftslots[open] .disclosure {
  transform: rotate(90deg);
}
.craftslots summary b {
  margin-left: auto;
  color: #8cd8c3;
}
.slotgrid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
  padding: 2px 10px 10px;
}
.craftslots .slotgrid label {
  display: grid;
  gap: 3px;
  min-width: 0;
  margin: 0;
  color: #b8c6d2;
  font-size: 12px;
}
.slotfield {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 0 6px;
  background: #111a24;
  border: 1px solid #415063;
  border-radius: 4px;
}
.slotfield small {
  color: #91a4b6;
}
.slotfield:focus-within {
  border-color: #85cdb9;
}
.slotfield input {
  width: 100%;
  min-width: 0;
  height: 25px;
  border: 0;
  background: transparent;
  color: #edf4f7;
  outline: none;
  font: inherit;
}
.affixside {
  color: #a2b7c2;
  font-size: 10px;
}
.group-range {
  max-width: 20rem;
}
.group-range input:focus-visible {
  outline: 2px solid #99d4c3;
  outline-offset: 1px;
}
</style>

<style scoped>
.jumpbar {
  display: flex;
  flex: none;
  align-items: center;
  gap: 5px;
  padding: 4px 12px;
  border-bottom: 1px solid #354355;
  background: #1a2330;
}
.jumpbar button {
  font-size: 12px;
  padding: 3px 7px;
  border-radius: 4px;
  color: #bed2de;
}
.jumpbar button:hover {
  background: #2c3d4e;
}
.jumpbar b {
  color: #a4dfca;
}
.jumpbar button:last-child:nth-child(3) {
  margin-left: auto;
}
.shell :focus-visible {
  outline: 2px solid #76cbb7;
  outline-offset: 1px;
}
.group-range {
  max-width: 20rem;
}
.group-range input:focus-visible {
  outline: 2px solid #99d4c3;
  outline-offset: 1px;
}
</style>
<style scoped>
.quote-summary {
  margin: 9px 12px;
  padding: 9px 12px 7px;
  border: 1px solid #47505b;
  border-left: 3px solid #d7b771;
  border-radius: 7px;
  background: linear-gradient(110deg, #302c25, #202a33 52%, #1c242e);
}
.quote-summary .startingprice {
  display: flex;
  align-items: baseline;
  gap: 6px;
  padding: 0;
  color: #f2dcaa;
  font-size: 14px;
}
.quote-summary .startingprice strong {
  font-size: 28px;
  line-height: 1.12;
  letter-spacing: -0.035em;
  font-variant-numeric: tabular-nums;
  color: #fff0c9;
}
.quote-summary .startingprice img {
  width: 22px;
  height: 22px;
  align-self: center;
}
.quote-summary .startingprice small {
  font-size: 11px;
  color: #c2c8cf;
}
.quote-summary :deep(.trend) {
  padding: 5px 0;
}
.quote-summary .priceband {
  margin: 4px 0 0;
  padding: 5px 0 0;
  border: 0;
  border-top: 1px solid #ffffff20;
}
.group-range {
  max-width: 20rem;
}
.group-range input:focus-visible {
  outline: 2px solid #99d4c3;
  outline-offset: 1px;
}
</style>
<style scoped>
.search-workspace > .listings {
  flex: 0 1 clamp(160px, 33vh, 265px);
  min-height: min(160px, 35vh);
  padding: 0 16px 8px;
  overflow: auto;
  scrollbar-gutter: stable;
  border-top: 1px solid #435467;
  background: #18212b;
}
.itembar .pickerBtn {
  display: inline-grid;
  place-items: center;
  box-sizing: border-box;
  flex: 0 0 30px;
  width: 30px;
  height: 30px;
  padding: 0;
  line-height: 1;
}
.pickerBtn svg {
  display: block;
  width: 17px;
  height: 17px;
}
.jumpbar {
  flex-wrap: wrap;
  align-items: center;
}
.mod-search-action .game-primary {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 9px;
  background: #b4e7d1;
  color: #152d24;
  border-radius: 5px;
  font-weight: 700;
}
.mod-search-action .game-primary:hover {
  background: #cbf5e1;
}
.advanced-search > summary {
  cursor: pointer;
  user-select: none;
  color: #becdd8;
  padding: 5px 0;
}
.advanced-search b {
  color: #9edbc2;
}
.mod-actions {
  display: flex;
  gap: 7px;
  align-items: center;
}
.listings .ask-price {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: #f0d9a8;
  font-variant-numeric: tabular-nums;
}
.listings .ask-price .currency-name {
  color: #c6d2dd;
  font-size: 12px;
}
.listings .ask-price .coin {
  width: 19px;
  height: 19px;
  object-fit: contain;
}
.listings tbody td {
  padding: 5px 6px;
}
.listings tbody tr:nth-child(even) {
  background: #202b37;
}
.listings tbody td:last-child {
  color: #aabac7;
}
.marketbar .fx-toggle {
  display: inline-grid;
  place-items: center;
  width: 28px;
  height: 26px;
  border: 1px solid #405160;
  border-radius: 4px;
}
.fx-toggle {
  font-size: 11px;
  color: #b7c7d2;
}
.fx-toggle[aria-pressed='true'] {
  color: #9fe2c6;
}
.gamequery {
  display: grid;
  gap: 5px;
  padding: 8px;
  background: #253340;
  border-radius: 5px;
}
.gamequery label {
  display: grid;
  grid-template-columns: 95px 1fr;
  align-items: center;
}
.gamequery input {
  min-width: 0;
}
.gamequery div {
  display: flex;
  justify-content: flex-end;
  gap: 5px;
}
.stat-builder {
  margin: 6px 0;
}
.addgroup {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 9px;
  border: 1px solid #48675f;
  border-radius: 5px;
  background: #21332f;
  color: #b5e4d6;
  cursor: pointer;
  user-select: none;
}
.addgroup:hover {
  background: #2a433d;
}
.addgroup span {
  font: 16px/1 sans-serif;
}
.statgroup {
  display: grid;
  gap: 7px;
  margin-top: 6px;
  padding: 10px;
  border: 1px solid #3a515d;
  border-radius: 6px;
  background: #1d2833;
}
.statgroup header,
.statbounds,
.statrule {
  display: flex;
  align-items: center;
  gap: 6px;
}
.statgroup .foldgroup {
  flex: 1;
  text-align: left;
}
.statrule span {
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
}
.statgroup {
  min-width: 0;
}
.statgroup header select {
  max-width: 42%;
}
.statrule {
  flex-wrap: wrap;
}
.statbounds {
  flex-shrink: 0;
}
.statgroup small {
  color: #b4c5cd;
}
.statgroup select,
.statgroup input {
  min-width: 0;
  max-width: 100%;
}
.statbounds input {
  width: 54px;
}
.statrule {
  border-top: 1px solid #35434e;
  padding-top: 5px;
}
.statgroup > select {
  width: 100%;
}
.listings .marketbar {
  margin: 3px 0;
}
.listings h2 {
  margin: 0 0 4px;
  padding-top: 8px;
}
.listings thead {
  position: sticky;
  top: 0;
  z-index: 1;
  background: #253241;
}
.group-range {
  max-width: 20rem;
}
.group-range input:focus-visible {
  outline: 2px solid #99d4c3;
  outline-offset: 1px;
}
</style>
<style scoped>
.shell .ladder-shortcut {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 7px;
  border: 1px solid #476056;
  background: #223830;
  color: #bcdfce;
  border-radius: 5px;
  -webkit-app-region: no-drag;
}
.ladder-shortcut img {
  width: 14px;
  height: 14px;
}
@media (max-width: 420px) {
  .shell .realm {
    display: none;
  }
}
.group-range {
  max-width: 20rem;
}
.group-range input:focus-visible {
  outline: 2px solid #99d4c3;
  outline-offset: 1px;
}
</style>

<style scoped>
.favorite-trigger,
.lot-star {
  color: #d7b66e;
  padding: 3px 6px;
}
.saved-list {
  flex: none;
  max-height: 35vh;
  overflow: auto;
  padding: 10px 16px;
  background: #202b37;
  border-bottom: 1px solid #405061;
}
.saved-filters,
.saved-row,
.saved-open {
  display: flex;
  align-items: center;
  gap: 8px;
}
.saved-filters {
  margin: 8px 0;
}
.saved-filters input,
.saved-open {
  flex: 1;
  min-width: 0;
}
.saved-filters select {
  max-width: 45%;
}
.saved-row {
  border-top: 1px solid #354352;
}
.saved-open img {
  width: 32px;
  height: 32px;
  object-fit: contain;
}
.saved-open span {
  min-width: 0;
}
.saved-open b,
.saved-open small {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.saved-open small {
  color: #aeb9c6;
}
.saved-list button {
  padding: 5px;
  text-align: left;
}
.group-range {
  max-width: 20rem;
}
.group-range input:focus-visible {
  outline: 2px solid #99d4c3;
  outline-offset: 1px;
}
</style>

<style scoped>
.shell .aw-titlebar {
  gap: 5px;
  padding: 0 8px;
  white-space: nowrap;
}
.aw-titlebar > strong,
.aw-titlebar > .realm,
.aw-titlebar > button,
.aw-titlebar > .settings {
  flex: none;
}
.shell .aw-titlebar > button,
.aw-titlebar :deep(.settings > button) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 27px;
  box-sizing: border-box;
  line-height: 1;
  padding: 0 7px;
}
.shell .aw-titlebar > .favorite-trigger,
.shell .aw-titlebar > .aw-close,
.aw-titlebar :deep(.settings > button) {
  width: 26px;
  padding: 0;
}
@media (max-width: 450px) {
  .shell .aw-titlebar > .realm {
    display: none;
  }
}
@media (max-width: 395px) {
  .aw-titlebar .nav-label {
    display: none;
  }
  .shell .aw-titlebar > .openmarket,
  .shell .aw-titlebar > .ladder-shortcut {
    width: 29px;
    padding: 0;
  }
}
.group-range {
  max-width: 20rem;
}
.group-range input:focus-visible {
  outline: 2px solid #99d4c3;
  outline-offset: 1px;
}
</style>

<style scoped>
.mod-search-action {
  padding: 8px 0 2px;
}
.mod-search-action + .gamequery {
  margin-top: 6px;
}
.game-primary .beta-label {
  border: 1px solid currentColor;
  border-radius: 3px;
  padding: 0 3px;
  font-size: 9px;
  line-height: 14px;
}
.group-range {
  max-width: 20rem;
}
.group-range input:focus-visible {
  outline: 2px solid #99d4c3;
  outline-offset: 1px;
}
</style>

<style scoped>
.shell .gamequery {
  gap: 7px;
  padding: 10px;
  border: 1px solid #384758;
  border-radius: 6px;
  background: #1c2632;
}
.shell .gamequery label {
  grid-template-columns: 88px minmax(0, 1fr);
  gap: 6px;
}
.shell .gamequery input {
  width: 100%;
  box-sizing: border-box;
  background: #121a24;
  border: 1px solid #445465;
  border-radius: 4px;
  padding: 4px 7px;
  color: #edf2f6;
}
.shell .gamequery > div {
  gap: 8px;
}
.shell .gamequery button {
  padding: 4px 10px;
  border: 1px solid #435260;
  border-radius: 4px;
}
.shell .gamequery button:last-child {
  background: #b4e7d1;
  color: #152d24;
  font-weight: 700;
}
.shell .gamequery .query-error {
  color: #f0c989;
}
.group-range {
  max-width: 20rem;
}
.group-range input:focus-visible {
  outline: 2px solid #99d4c3;
  outline-offset: 1px;
}
</style>

<style scoped>
.shell .quote-summary {
  display: block;
  margin: 6px 12px;
  padding: 0;
  border: 0;
  background: none;
}
.offer-quote {
  text-align: center;
  background: linear-gradient(110deg, #242d39, #303b4a);
  border: 1px solid #404c5d;
  border-radius: 6px;
  overflow: hidden;
}
.offer-heading {
  font-size: 10px;
  line-height: 16px;
  letter-spacing: 0.06em;
  color: #cab895;
}
.offer-amount,
.offer-amount span {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  flex-wrap: wrap;
}
.offer-amount {
  padding: 0 8px 4px;
  color: #e8d3a4;
  font:
    16px Georgia,
    serif;
}
.offer-amount b {
  font-size: 23px;
  color: #fff1d2;
}
.offer-amount img {
  width: 24px;
  height: 24px;
  object-fit: contain;
}
.offer-amount em {
  font: 12px sans-serif;
}
.offer-seller {
  background: #191d22;
  color: #aab2bd;
  font-size: 11px;
  line-height: 19px;
}
.offer-seller strong {
  margin-left: 4px;
  color: #e6d9be;
}
.shell .quote-summary .priceband {
  margin: 0;
  padding: 3px 2px;
  border: 0;
}
.shell .quote-summary :deep(.trend) {
  margin: 4px 0 6px;
}

.listings .table-stripped {
  border-spacing: 0;
  width: 100%;
  font-variant-numeric: tabular-nums;
}
.listings .table-stripped tbody tr:nth-child(odd) {
  background: #2a3544;
}
.listings .table-stripped tbody tr:nth-child(even) {
  background: #202935;
}
.listings .table-stripped tbody td {
  padding: 4px 7px;
  border-bottom: 0;
  line-height: 1.2;
}
.listings .table-stripped tbody tr:hover {
  background: #384657;
}
.listings .table-stripped tbody td:last-child {
  color: #afc5d9;
}
.shell .advanced-search > summary {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 10px;
  border: 1px solid #435a64;
  border-radius: 5px;
  background: #22313b;
  color: #dae9ed;
  font-weight: 600;
  cursor: pointer;
  list-style: none;
}
.shell .advanced-search > summary svg {
  width: 16px;
  height: 16px;
  color: #a5d8c6;
}
.shell .advanced-search > summary::after {
  content: '';
  margin-left: auto;
  width: 6px;
  height: 6px;
  border: solid currentColor;
  border-width: 0 1.5px 1.5px 0;
  transform: rotate(45deg);
}
.shell .advanced-search[open] > summary::after {
  transform: rotate(225deg);
}
.shell .advanced-search > summary:hover {
  background: #2b3d47;
}
.shell .priceband > summary {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: #a9b6c5;
  font-size: 11px;
  font-weight: 400;
  cursor: pointer;
  list-style: none;
}
.shell .priceband > summary::after {
  content: '+';
  color: #adbac9;
}
.shell .priceband[open] > summary::after {
  content: '−';
}
.shell .priceband > summary:hover {
  text-decoration: underline;
}
.shell .advanced-search > summary::-webkit-details-marker,
.shell .priceband > summary::-webkit-details-marker {
  display: none;
}
.shell .advanced-search > summary:focus-visible,
.shell .priceband > summary:focus-visible {
  outline: 2px solid #99d4c3;
  outline-offset: 2px;
}
.mod-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  margin: 6px 0;
}
.mod-heading h2 {
  margin: 0;
}
.mod-heading label {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 11px;
}
.base-scope {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  margin: 8px 0;
}
.base-scope label {
  display: grid;
  min-width: 0;
  gap: 3px;
  font-size: 11px;
  color: #b7c4d1;
}
.shell .scrollbody {
  overflow-anchor: none;
  scrollbar-gutter: stable;
}
.statgroup .statrule {
  display: grid;
  gap: 7px;
  padding: 8px;
  border: 1px solid #394756;
  background: #19222d;
  border-radius: 5px;
}
.rule-name {
  display: flex;
  align-items: center;
  gap: 6px;
}
.rule-name strong {
  flex: 1;
  font-size: 12px;
  overflow-wrap: anywhere;
}
.rule-name small {
  font-size: 10px;
  background: #2b3d4c;
  border-radius: 3px;
  padding: 2px 5px;
}
.rule-name button {
  color: #aebbc8;
  padding: 2px 6px;
}
.rule-fields {
  display: flex;
  gap: 7px;
  align-items: end;
}
.rule-fields label {
  display: grid;
  gap: 3px;
  min-width: 0;
  flex: 1;
  color: #acbac7;
  font-size: 10px;
}
.rule-fields input,
.rule-fields .choice-trigger {
  width: 100%;
  box-sizing: border-box;
  height: 26px;
  background: #121b25;
  border: 1px solid #425365;
  border-radius: 4px;
  color: #e3eaf0;
  padding: 3px 6px;
}
.group-range {
  max-width: 20rem;
}
.group-range input:focus-visible {
  outline: 2px solid #99d4c3;
  outline-offset: 1px;
}
.listing-card {
  position: fixed;
  z-index: 1000;
  box-sizing: border-box;
  overflow: auto;
  overscroll-behavior: contain;
  padding: 10px 12px;
  border: 1px solid #806848;
  border-radius: 6px;
  background: #211d18;
  color: #eee1c9;
  box-shadow: 0 4px 14px #0009;
}
.listing-card header {
  display: flex;
  align-items: center;
  gap: 9px;
  padding-bottom: 6px;
  border-bottom: 1px solid #504538;
}
.listing-card header img {
  width: 34px;
  height: 34px;
  object-fit: contain;
}
.listing-card strong {
  font:
    18px Georgia,
    serif;
  color: #f3d794;
}
.listing-card small,
.listing-card footer {
  display: block;
  font-size: 11px;
  color: #c6b8a0;
}
.listing-card footer {
  margin-top: 5px;
}
.lot-implicit {
  color: #98c5eb;
}
.lot-implicit,
.lot-affix {
  padding: 4px 0;
}
.lot-affix {
  display: flex;
  justify-content: space-between;
  gap: 6px;
  border-bottom: 1px solid #ffffff0e;
}
.lot-affix b {
  color: #dfb663;
  white-space: nowrap;
}
.search-workspace {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}
@media (min-width: 740px) {
  .wide .search-workspace {
    display: grid;
    grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
  }
  .wide .search-workspace > .listings {
    min-height: 0;
    border-top: 0;
    border-left: 1px solid #435467;
    padding-top: 10px;
  }
  .wide .search-workspace > .scrollbody {
    min-width: 0;
  }
}
@media (min-width: 740px) {
  .wide .stat-builder .mod-actions {
    justify-content: space-between;
    margin: 10px 0;
  }
  .wide .statgroup {
    padding: 0 10px 10px;
    border-color: #435362;
    background: #18222d;
  }
  .wide .statgroup header {
    margin: 0 -10px;
    padding: 6px 10px;
    background: #2a3846;
    border-radius: 5px 5px 0 0;
  }
  .wide .statgroup .statrule {
    grid-template-columns: minmax(0, 1fr) minmax(158px, 42%);
    align-items: center;
    padding: 7px;
    background: #202c37;
  }
  .wide .rule-fields {
    gap: 4px;
  }
  .wide .rule-fields input {
    font-variant-numeric: tabular-nums;
  }
  .wide .statgroup .finder {
    margin-top: 3px;
  }
  .wide .statgroup .rule-name {
    flex-wrap: wrap;
  }
  .wide .rule-name strong {
    min-width: 7em;
  }
}
.implicit-mod .check {
  grid-column: 1/-1;
}
.implicit-mod .affixside {
  color: #91a9bb;
}
</style>

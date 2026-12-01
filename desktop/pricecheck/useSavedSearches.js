import { computed, ref } from 'vue';
import { locale, t } from '../locale';
import { itemIcon } from '../marketArt';
export function useSavedSearches(catalog, item, slotRules, searchBase, activeQuery) {
  const favoriteWords = {
    ru: ['Избранное', 'Пока нет сохранённых поисков', 'Удалить из избранного'],
    en: ['Favorites', 'No saved searches yet', 'Remove favorite'],
    zh: ['收藏', '暂无收藏', '移除收藏'],
    ko: ['즐겨찾기', '저장한 검색이 없습니다', '즐겨찾기 삭제'],
  };
  const favoriteText = computed(
    () => favoriteWords[locale.value.split('-')[0]] || favoriteWords.en,
  );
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
          words.every((w) =>
            [v.entry.title, v.baseName, v.mods].join(' ').toLowerCase().includes(w),
          ),
      );
  });
  const favorites = ref(initialFavorites);
  const favoriteIds = computed(() => new Set(favorites.value.map((entry) => entry.id)));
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
    const {
      title,
      source,
      rarity,
      ilvl,
      mods,
      rolls,
      sides,
      tiers,
      origins,
      family,
      implicit,
      socketInfo,
    } = item.value;
    const entry = {
      id,
      title:
        source === 'trade' ? catalog.value.bases[searchBase.value] || t('Поиск предметов') : title,
      query: activeQuery.value,
      card: {
        title,
        source,
        rarity,
        ilvl,
        mods,
        rolls,
        sides,
        tiers,
        origins,
        family,
        implicit,
        socketInfo,
      },
    };
    favorites.value.unshift(JSON.parse(JSON.stringify(entry)));
    localStorage.setItem(favoritesKey, JSON.stringify(favorites.value));
  }
  function removeListing(id) {
    favorites.value = favorites.value.filter((entry) => entry.id !== id);
    localStorage.setItem(favoritesKey, JSON.stringify(favorites.value));
  }

  return {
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
  };
}

import { computed, onScopeDispose, ref } from 'vue';
import { destinations, removeDestination } from '../destinations';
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
  function cleanFavoriteTitle(title) {
    return (typeof title === 'string' ? title : '').replace(/^(?:Buy\s+)+/i, '').trim();
  }
  function readFavorites() {
    let rows = [];
    try {
      const stored = JSON.parse(localStorage.getItem(favoritesKey) || '[]');
      if (Array.isArray(stored))
        rows = stored.filter(
          (entry) => entry?.query && typeof entry.query === 'object' && !Array.isArray(entry.query),
        );
    } catch {
      // Use an empty favorites list when local storage is unavailable or invalid.
    }
    for (const entry of rows) {
      const q = entry.query;
      q.mods = Array.isArray(q.mods) ? q.mods.filter((mod) => mod && typeof mod === 'object') : [];
      q.groups = Array.isArray(q.groups)
        ? q.groups.filter((group) => group && typeof group === 'object')
        : [];
      for (const group of q.groups) {
        group.rules = Array.isArray(group.rules)
          ? group.rules.filter((rule) => rule && typeof rule === 'object')
          : [];
      }
      if (Array.isArray(q.empty)) {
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
      if (entry.card && typeof entry.card === 'object') {
        entry.card.title = cleanFavoriteTitle(entry.card.title);
        entry.id = JSON.stringify([entry.card.title, entry.query]);
      }
    }
    return rows;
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
    if (entry.route)
      return {
        entry,
        category: entry.route.section,
        mods: t(
          { market: 'Рынок', guides: 'Вики', ladder: 'Ладдер', hud: 'HUD', home: 'Главная' }[
            entry.route.section
          ],
        ),
        baseName: '',
        icon: entry.icon,
      };
    const q = entry.query,
      base = q.searchBase || q.base || '',
      uid = q.exact ? q.uid || '' : '';
    const baseName = catalog.value.bases[base] || base;
    const slot = catalog.value.baseFilters?.[base]?.[0];
    const isRune = slot
      ? ['Rune', 'DwarvenRune'].includes(slot)
      : base.startsWith('rune_') || base === 'dwarven_rune';
    const isIdol = slot ? slot === 'Idol' : /idol/i.test(base);
    const category = uid ? 2 : isRune ? 3 : isIdol ? 4 : base ? 5 : 6;
    const mods = [...q.mods, ...q.groups.flatMap((g) => g.rules || [])]
      .map((m) => m.label)
      .filter(Boolean)
      .join(' · ');
    const typeLabels = [];
    if (uid) typeLabels.push(favoriteUI.value[2]);
    if (isRune) typeLabels.push(favoriteUI.value[3]);
    if (isIdol) typeLabels.push(favoriteUI.value[4]);
    return {
      entry,
      category,
      mods,
      baseName,
      typeLabels,
      icon: itemIcon(base, uid) || './tray.png',
    };
  }
  const filteredFavorites = computed(() =>
    [...destinations.value, ...favorites.value].map(favoriteView),
  );
  const favorites = ref(readFavorites());
  function syncFavorites(event) {
    if (event.storageArea === localStorage && (event.key === favoritesKey || event.key === null))
      favorites.value = readFavorites();
  }
  window.addEventListener('storage', syncFavorites);
  onScopeDispose(() => window.removeEventListener('storage', syncFavorites));
  function saveFavorites(rows, event) {
    localStorage.setItem(favoritesKey, JSON.stringify(rows));
    favorites.value = rows;
    window.oath.usageView(event);
  }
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
    const rows = readFavorites();
    if (rows.some((entry) => entry.id === id)) {
      favorites.value = rows;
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
      olderRoll,
      socketInfo,
    } = item.value;
    const entry = {
      savedAt: Date.now(),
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
        olderRoll,
        socketInfo,
      },
    };
    saveFavorites([JSON.parse(JSON.stringify(entry)), ...rows], 'fav-add');
  }
  function removeListing(id) {
    const dest = destinations.value.find((e) => e.id === id);
    if (dest) return removeDestination(id);
    const rows = readFavorites();
    const remaining = rows.filter((entry) => entry.id !== id);
    if (remaining.length === rows.length) favorites.value = rows;
    else saveFavorites(remaining, 'fav-remove');
  }

  return {
    favoriteLabel,
    emptyFavoriteLabel,
    removeLabel,
    favoritesOpen,
    favorites: computed(() => [...destinations.value, ...favorites.value]),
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

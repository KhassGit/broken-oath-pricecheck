import { computed, ref, shallowRef } from 'vue';
import { t } from '../locale';
export function useItemScope(catalog, item, currency) {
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
  const defenceLabels = {
    Armour: 'Armour',
    Evasion: 'Evasion',
    EnergyShield: 'Energy Shield (ES)',
  };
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
    if (!defenceOptions.value.some((o) => o.value === defenceFilter.value))
      defenceFilter.value = '';
    changeBase('');
    exactUnique.value = false;
  }
  const baseChoices = computed(() =>
    Object.entries(catalog.value.bases)
      .filter(([id]) => eligibleBase(id))
      .sort((a, b) => a[1].localeCompare(b[1])),
  );
  const levelMin = ref(''),
    levelMax = ref('');

  const searchRarity = ref(''),
    exactUnique = ref(false);
  function setExact(value) {
    exactUnique.value = value;
    if (value) changeBase(item.value.base);
    currency.value = '';
  }

  return {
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
  };
}

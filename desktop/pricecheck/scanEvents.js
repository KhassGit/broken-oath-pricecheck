import { scannedModifiers } from './scanResult.mjs';

export function createScanHandler({
  item,
  mods,
  showPicker,
  status,
  wideRows,
  catalog,
  searchBase,
  requestRows,
  gamePreview,
  resolveItem,
  preserveTrade,
  resetForItem,
}) {
  return function receiveSearchEvent(data) {
    if (data.kind === 'scanning') {
      gamePreview.value = false;
      item.value = null;
      mods.value = [];
      showPicker.value = false;
      status.value = 'Распознаю предмет…';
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
      gamePreview.value = false;
      if (item.value) {
        status.value = data.message;
        return;
      }
      item.value = null;
      mods.value = [];
      showPicker.value = true;
      status.value = data.message;
      return;
    }
    if (data.kind !== 'item') return;

    data = resolveItem(data);
    const previous = item.value;
    if (data.background && (!previous || previous.base !== data.base || previous.uid !== data.uid))
      return;
    const continuingTrade =
      previous?.source === 'trade' && data.source === 'trade' && preserveTrade?.();
    item.value = data;
    mods.value = scannedModifiers(data, mods.value);
    if (!data.background && !continuingTrade) resetForItem(data);
  };
}

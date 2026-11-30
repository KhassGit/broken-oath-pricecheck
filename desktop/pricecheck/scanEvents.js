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
  resetForItem,
}) {
  return function receiveSearchEvent(data) {
    if (data.kind === 'scanning') {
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
      item.value = null;
      mods.value = [];
      showPicker.value = true;
      status.value = data.message;
      return;
    }
    if (data.kind !== 'item') return;

    data = resolveItem(data);
    item.value = data;
    mods.value = scannedModifiers(data, mods.value);
    if (!data.background) resetForItem(data);
  };
}

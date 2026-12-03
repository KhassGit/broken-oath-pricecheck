import { ref } from 'vue';
import { itemIcon } from './marketArt';
import cubeItems from './guides/cubeItems.json';
import { cubeRecords } from './guides/cubeRecords.js';
const key = 'favorite-destinations-v1';
function read() {
  try {
    const rows = JSON.parse(localStorage.getItem(key) || '[]');
    if (!Array.isArray(rows)) return [];
    const valid = rows.filter(
      (row) =>
        typeof row?.id === 'string' &&
        typeof row.route?.section === 'string' &&
        typeof row.title === 'string',
    );
    for (const row of valid) {
      const wiki = row.route.wiki;
      if (row.route.section !== 'guides') continue;
      if (wiki?.category === 'cube' && wiki.group === 'operations') {
        const recipe = cubeRecords.find((entry) => entry.id === wiki.id);
        if (recipe) row.icon = './market-art/' + recipe.icon + '.webp';
      }
      if (
        wiki?.category === 'uniqueItems' &&
        typeof wiki.id === 'string' &&
        wiki.id.startsWith('unique-')
      ) {
        const uid = wiki.id.slice(7);
        const item = cubeItems.uniques.find((entry) => entry.id === uid);
        const icon = itemIcon(item?.base, uid);
        if (icon && icon !== './tray.png') row.icon = icon;
      }
    }
    return valid;
  } catch {
    return [];
  }
}
export const destinations = ref(read());
window.addEventListener('storage', (event) => {
  if (event.key === key || event.key === null) destinations.value = read();
});
export const destinationId = (route) => JSON.stringify(route);
function save(rows, event) {
  localStorage.setItem(key, JSON.stringify(rows));
  destinations.value = rows;
  window.oath.usageView(event);
}
export function removeDestination(id) {
  const rows = read();
  const remaining = rows.filter((entry) => entry.id !== id);
  if (remaining.length === rows.length) destinations.value = rows;
  else save(remaining, 'fav-remove');
}
export function toggleDestination(route, title, icon) {
  const id = destinationId(route);
  const rows = read();
  if (rows.some((entry) => entry.id === id)) return removeDestination(id);
  save([{ id, route, title, icon, savedAt: Date.now() }, ...rows], 'fav-add');
}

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
export function toggleDestination(route, title, icon) {
  const id = destinationId(route);
  const rows = read();
  destinations.value = rows.some((r) => r.id === id)
    ? rows.filter((r) => r.id !== id)
    : [{ id, route, title, icon, savedAt: Date.now() }, ...rows];
  localStorage.setItem(key, JSON.stringify(destinations.value));
  window.oath.usageView(destinations.value.length > rows.length ? 'fav-add' : 'fav-remove');
}

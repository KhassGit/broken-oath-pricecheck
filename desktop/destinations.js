import { ref } from 'vue';
const key = 'favorite-destinations-v1';
function read() {
  try {
    const rows = JSON.parse(localStorage.getItem(key) || '[]');
    if (!Array.isArray(rows)) return [];
    return rows.filter(
      (row) =>
        typeof row?.id === 'string' &&
        typeof row.route?.section === 'string' &&
        typeof row.title === 'string',
    );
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

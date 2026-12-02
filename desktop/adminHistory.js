import { createApp, h, shallowRef } from 'vue';
import RiftHistory from './personal/RiftHistory.vue';
const mount = document.querySelector('#history-app');
if (mount) {
  const payload = shallowRef(null),
    error = shallowRef(false);
  createApp({
    setup() {
      return () =>
        payload.value?.sessions?.length
          ? h(RiftHistory, {
              sessions: payload.value.sessions,
              adminAnalytics: true,
              quotes: payload.value.lootQuotes,
              date: payload.value.quoteDate,
            })
          : h(
              'section',
              error.value
                ? 'Не удалось загрузить историю разломов'
                : payload.value
                  ? 'История разломов ещё не получена'
                  : 'Загрузка истории разломов…',
            );
    },
  }).mount(mount);
  async function refresh() {
    try {
      const res = await fetch(
        '/rift-history?profile=' +
          encodeURIComponent(new URLSearchParams(location.search).get('profile')),
        { cache: 'no-store' },
      );
      if (!res.ok) throw Error();
      payload.value = await res.json();
      error.value = false;
    } catch {
      error.value = true;
    }
    setTimeout(refresh, 60000);
  }
  refresh();
}

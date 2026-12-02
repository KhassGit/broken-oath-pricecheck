import { createApp, h, shallowRef } from 'vue';
import { locale } from './locale';
import RiftHistory from './personal/RiftHistory.vue';
const mount = document.querySelector('#history-app');
if (mount) {
  locale.value = document.cookie.split('; ').includes('oath_admin_lang=en') ? 'en' : 'ru';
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
                ? locale.value === 'en'
                  ? 'Could not load Rift history'
                  : 'Не удалось загрузить историю разломов'
                : payload.value
                  ? locale.value === 'en'
                    ? 'No Rift history received yet'
                    : 'История разломов ещё не получена'
                  : locale.value === 'en'
                    ? 'Loading Rift history…'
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

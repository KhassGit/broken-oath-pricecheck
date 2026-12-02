import { createApp, h, shallowRef } from 'vue';
import { locale } from './locale';
import RiftHistory from './personal/RiftHistory.vue';
const mount = document.querySelector('#history-app');
if (mount) {
  locale.value = document.cookie.split('; ').includes('oath_admin_lang=en') ? 'en' : 'ru';
  const groups = shallowRef([]),
    selected = shallowRef(''),
    profile = new URLSearchParams(location.search).get('profile');
  let generation = 0,
    pinned = false;
  const label = (id) =>
    id === 'legacy'
      ? locale.value === 'en'
        ? 'Earlier history · league unknown'
        : 'Ранняя история · лига неизвестна'
      : id.startsWith('private-')
        ? 'Private · ' + id.slice(8, 16)
        : id;
  const payload = shallowRef(null),
    error = shallowRef(false);
  createApp({
    setup() {
      return () =>
        h('div', [
          groups.value.length
            ? h('label', [
                locale.value === 'en' ? 'League ' : 'Лига ',
                h(
                  'select',
                  {
                    value: selected.value,
                    onChange: (e) => {
                      pinned = true;
                      selected.value = e.target.value;
                      payload.value = null;
                      refresh();
                    },
                  },
                  groups.value.map((row) => h('option', { value: row.league }, label(row.league))),
                ),
              ])
            : null,
          payload.value?.gameLeague
            ? h(
                'small',
                (locale.value === 'en' ? 'Game log · ' : 'По журналу игры · ') +
                  label(payload.value.gameLeague),
              )
            : null,
          payload.value?.sessions?.length
            ? h(RiftHistory, {
                key: selected.value,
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
              ),
        ]);
    },
  }).mount(mount);
  async function refresh() {
    const seq = ++generation;
    try {
      const base = '/rift-history?profile=' + encodeURIComponent(profile);
      const opts = { cache: 'no-store' };
      const list = await fetch(base + '&leagues=1', opts);
      if (!list.ok) throw Error();
      const items = await list.json();
      if (seq !== generation) return;
      groups.value = items;
      if (!pinned || !items.some((x) => x.league === selected.value))
        selected.value = items[0]?.league || 'legacy';
      const res = await fetch(base + '&league=' + encodeURIComponent(selected.value), {
        cache: 'no-store',
      });
      if (!res.ok) throw Error();
      const data = await res.json();
      if (seq !== generation) return;
      payload.value = data;
      error.value = false;
    } catch {
      if (seq === generation) error.value = true;
    }
  }
  refresh();
  setInterval(refresh, 60000);
}

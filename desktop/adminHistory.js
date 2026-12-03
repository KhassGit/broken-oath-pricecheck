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
  const lastRefresh = shallowRef(null);
  const payload = shallowRef(null),
    error = shallowRef(false);
  createApp({
    setup() {
      return () =>
        h('div', [
          groups.value.length > 1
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
                      error.value = false;
                      refresh();
                    },
                  },
                  groups.value.map((row) => h('option', { value: row.league }, label(row.league))),
                ),
              ])
            : groups.value.length === 1 && selected.value !== payload.value?.gameLeague
              ? h(
                  'small',
                  (locale.value === 'en' ? 'League · ' : 'Лига · ') + label(selected.value),
                )
              : null,
          error.value && payload.value
            ? h(
                'p',
                { role: 'status' },
                (locale.value === 'en'
                  ? 'Refresh failed. Last loaded '
                  : 'Обновление не удалось. Последняя загрузка ') +
                  lastRefresh.value.toLocaleTimeString(locale.value),
              )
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
                error.value && !payload.value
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
  let loading = false;
  async function refresh() {
    loading = true;
    const seq = ++generation;
    try {
      const base = '/rift-history?profile=' + encodeURIComponent(profile);
      const options = () => ({ cache: 'no-store', signal: AbortSignal.timeout(180000) });
      const list = await fetch(base + '&leagues=1', options());
      if (!list.ok) throw Error();
      const items = await list.json();
      if (seq !== generation) return;
      groups.value = items;
      if (!pinned || !items.some((x) => x.league === selected.value)) {
        const next = items[0]?.league || 'legacy';
        if (selected.value !== next) payload.value = null;
        selected.value = next;
      }
      const res = await fetch(base + '&league=' + encodeURIComponent(selected.value), options());
      if (!res.ok) throw Error();
      let data = await res.json();
      if (data.historyParts !== undefined) {
        if (
          !Number.isInteger(data.historyParts) ||
          data.historyParts < 2 ||
          data.historyParts > 32 ||
          !Number.isSafeInteger(data.revision)
        )
          throw Error('Invalid history manifest');
        const parts = [];
        for (let i = 0; i < data.historyParts; i++) {
          if (seq !== generation) return;
          const part = await fetch(
            res.url + '&revision=' + data.revision + '&member=' + i,
            options(),
          );
          if (!part.ok) throw Error('Incomplete history');
          parts.push(await part.arrayBuffer());
        }
        data = JSON.parse(await new Blob(parts).text());
        if (!Array.isArray(data.sessions)) throw Error('Invalid history');
      }
      if (seq !== generation) return;
      lastRefresh.value = new Date();
      payload.value = data;
      error.value = false;
    } catch {
      if (seq === generation) error.value = true;
    } finally {
      if (seq === generation) loading = false;
    }
  }
  refresh();
  setInterval(() => {
    if (!loading) refresh();
  }, 60000);
}

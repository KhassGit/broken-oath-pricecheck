import { createApp } from 'vue';
import { createI18n } from 'vue-i18n';
import PersonalStats from './personal/PersonalStats.vue';
import Economy from './Economy.vue';
import { locale } from './locale';
import { watch } from 'vue';
import App from './App.vue';
import './overlay.css';
import './controls.css';
const i18n = createI18n({
  legacy: false,
  locale: locale.value,
  messages: {
    ru: { more: 'Другие моды' },
    en: { more: 'More modifiers' },
    zh: { more: '更多词缀' },
    ko: { more: '다른 속성' },
  },
});
watch(locale, (v) => {
  i18n.global.locale.value = v;
});
createApp(
  location.search.includes('hud=1')
    ? PersonalStats
    : location.search.includes('economy')
      ? Economy
      : App,
)
  .use(i18n)
  .mount('#app');

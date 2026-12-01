import { createApp } from 'vue';
import { createI18n } from 'vue-i18n';
import PersonalStats from './personal/PersonalStats.vue';
import Economy from './Economy.vue';
import { locale } from './locale';
import { watch } from 'vue';
import App from './App.vue';
import LotPreview from './pricecheck/LotPreview.vue';
import './overlay.css';
import './controls.css';
let alertAudio;
window.oath.onOfferSound(async (volume) => {
  if (!volume) return;
  alertAudio ??= new AudioContext();
  await alertAudio.resume();
  const now = alertAudio.currentTime;
  for (const [delay, frequency] of [
    [0, 660],
    [0.12, 880],
  ]) {
    const tone = alertAudio.createOscillator(),
      gain = alertAudio.createGain(),
      start = now + delay;
    tone.frequency.value = frequency;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume * 0.15, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.24);
    tone.connect(gain);
    gain.connect(alertAudio.destination);
    tone.start(start);
    tone.stop(start + 0.25);
  }
});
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
  location.search.includes('lot-preview')
    ? LotPreview
    : location.search.includes('hud=1')
      ? PersonalStats
      : location.search.includes('economy')
        ? Economy
        : App,
)
  .use(i18n)
  .mount('#app');

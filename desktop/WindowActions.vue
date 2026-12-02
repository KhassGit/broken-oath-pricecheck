<script setup>
import { locale } from './locale';
const controlMain = (action) => window.oath.control(action);
</script>
<template>
  <button
    class="close-window"
    :title="locale === 'ru' ? 'Свернуть' : 'Minimize'"
    :aria-label="locale === 'ru' ? 'Свернуть' : 'Minimize'"
    @click="controlMain('minimize-main')"
  >
    <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M3 11h10" stroke="currentColor" />
    </svg>
  </button>
  <button
    class="close-window"
    :title="locale === 'ru' ? 'Полный экран / обратно (Esc)' : 'Toggle full screen (Esc)'"
    :aria-label="locale === 'ru' ? 'Полный экран' : 'Full screen'"
    @click="controlMain('fullscreen-main')"
  >
    <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M2 6V2h4m4 0h4v4m0 4v4h-4m-4 0H2v-4" stroke="currentColor" fill="none" />
    </svg>
  </button>
</template>
<style scoped>
button {
  -webkit-app-region: no-drag;
  display: inline-grid;
  place-items: center;
  min-width: 24px;
  height: 26px;
  flex: none;
}
</style>

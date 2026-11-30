<script setup>
import { t } from './locale';
defineProps({ version: String });
const restart = () => window.oath.control('install');
</script>
<template>
  <div class="update-banner">
    <strong role="status">{{ t('Обновление готово') }} · v{{ version }}</strong>
    <button type="button" @click="restart">{{ t('Перезапустить сейчас') }}</button>
  </div>
</template>
<style scoped>
.update-banner {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 7px 12px;
  background: #233831;
  color: #e4f2eb;
  border-bottom: 1px solid #507065;
}
.update-banner button {
  background: #b3e4ca;
  color: #13281e;
  font-weight: 700;
  border-radius: 4px;
  padding: 5px 10px;
  -webkit-app-region: no-drag;
}
.update-banner button:focus-visible {
  outline: 2px solid white;
  outline-offset: 2px;
}
</style>

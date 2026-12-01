<script setup>
import { t } from './locale';
import { ref, onMounted, onUnmounted } from 'vue';
defineProps({ passive: Boolean });
const version = ref('');
let unsubscribe;
onMounted(() => {
  unsubscribe = window.oath.onReadyUpdate((value) => {
    version.value = value;
  });
});
onUnmounted(() => unsubscribe?.());
const restart = () => window.oath.control('install');
</script>
<template>
  <div v-if="version" class="update-banner" :class="{ passive }">
    <strong role="status"
      ><span v-if="passive" aria-hidden="true">↓ </span>{{ t('Обновление готово') }} · v{{
        version
      }}</strong
    >
    <button v-if="!passive" type="button" @click="restart">{{ t('Перезапустить сейчас') }}</button>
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
.update-banner.passive {
  width: fit-content;
  padding: 2px 6px;
  margin-bottom: 3px;
  background: #233b36;
  color: #a8e1cd;
  border: 1px solid #457363;
  border-radius: 3px;
  font-size: 0.8em;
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

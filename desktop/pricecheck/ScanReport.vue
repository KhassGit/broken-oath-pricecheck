<script setup>
import { ref } from 'vue';
import { t } from '../locale';
const props = defineProps(['scan']);
const open = ref(false),
  expected = ref(''),
  busy = ref(false),
  error = ref(false);
async function submit() {
  if (!expected.value.trim() || busy.value) return;
  busy.value = true;
  error.value = false;
  try {
    await window.oath.reportScan({
      title: props.scan.title || expected.value,
      body: [
        'Expected: ' + expected.value.trim(),
        'Detected: ' + (props.scan.title || 'Unrecognized'),
        'Base: ' + (props.scan.base || '—'),
        'Matched rolls: ' + JSON.stringify(props.scan.rolls || {}),
      ]
        .join('\n')
        .slice(0, 3500),
    });
  } catch {
    error.value = true;
  } finally {
    busy.value = false;
  }
}
</script>
<template>
  <section class="scan-report">
    <button :aria-expanded="open" @click="open = !open">{{ t('Ошибка распознавания?') }}</button>
    <form v-if="open" @submit.prevent="submit">
      <label
        >{{ t('Какой предмет или мод должен был определиться?')
        }}<input v-model="expected" maxlength="240"
      /></label>
      <button :disabled="!expected.trim() || busy">{{ t('Открыть черновик GitHub') }}</button>
      <small v-if="error">{{ t('Не удалось открыть отчёт. Попробуй ещё раз.') }}</small>
    </form>
  </section>
</template>
<style scoped>
.scan-report {
  margin: 4px 10px;
}
form,
label {
  display: grid;
  gap: 6px;
  margin-top: 6px;
}
form button {
  justify-self: start;
}
</style>

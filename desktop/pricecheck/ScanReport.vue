<script setup>
import { ref, computed } from 'vue';
import { t } from '../locale';
const props = defineProps(['scan', 'evidence']);
const open = ref(false),
  picture = ref(null),
  start = ref(null),
  box = ref(null),
  expected = ref(''),
  error = ref(false),
  busy = ref(false);
function toggle() {
  open.value = !open.value;
  if (open.value && !props.evidence) window.oath.control('scan-evidence');
}
function point(e) {
  const r = picture.value.getBoundingClientRect();
  return [
    Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)),
    Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)),
  ];
}
function begin(e) {
  start.value = point(e);
  box.value = null;
  e.currentTarget.setPointerCapture(e.pointerId);
}
function move(e) {
  if (!start.value) return;
  const [x, y] = start.value,
    [a, b] = point(e);
  box.value = {
    left: Math.min(x, a),
    top: Math.min(y, b),
    width: Math.abs(x - a),
    height: Math.abs(y - b),
  };
}
const crop = computed(() => {
  if (!picture.value || !box.value) return null;
  const b = box.value,
    w = picture.value.naturalWidth,
    h = picture.value.naturalHeight;
  const rect = {
    x: Math.round(b.left * w),
    y: Math.round(b.top * h),
    w: Math.round(b.width * w),
    h: Math.round(b.height * h),
  };
  return rect.w >= 16 && rect.h >= 16 ? rect : null;
});
const rows = computed(() => {
  const b = crop.value;
  return b
    ? (props.evidence.rows || [])
        .filter((r) => r.x >= b.x && r.x < b.x + b.w && r.y >= b.y && r.y < b.y + b.h)
        .map((r) => r.text)
    : [];
});
async function submit() {
  const b = crop.value;
  if (!b || !expected.value.trim() || busy.value) return;
  busy.value = true;
  error.value = false;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = b.w;
    canvas.height = b.h;
    canvas.getContext('2d').drawImage(picture.value, b.x, b.y, b.w, b.h, 0, 0, b.w, b.h);
    const body = [
      'Expected: ' + expected.value.trim(),
      'Detected: ' + (props.scan.title || 'Unrecognized'),
      'Base: ' + (props.scan.base || '—'),
      'Matched rolls: ' + JSON.stringify(props.scan.rolls || {}),
      'Scanner warnings: ' + JSON.stringify(props.scan.warnings || []),
      'OCR in selected area:',
      ...rows.value,
    ]
      .join('\n')
      .slice(0, 3500);
    await window.oath.reportScan({
      title: props.scan.title || expected.value,
      image: canvas.toDataURL(),
      body,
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
    <button @click="toggle" :aria-expanded="open">{{ t('Ошибка распознавания?') }}</button>
    <div v-if="open">
      <p v-if="!evidence">{{ t('Загрузка снимка…') }}</p>
      <p v-else-if="!evidence.image">{{ t('Нет снимка. Повтори сканирование в игре.') }}</p>
      <template v-else>
        <p>{{ t('Выдели подсказку предмета на снимке.') }}</p>
        <div
          class="selection"
          @pointerdown.prevent="begin"
          @pointermove="move"
          @pointerup="
            move($event);
            start = null;
          "
          @pointercancel="start = null"
        >
          <img
            ref="picture"
            draggable="false"
            :src="'data:image/png;base64,' + evidence.image"
            alt=""
          />
          <i
            v-if="box"
            :style="{
              left: box.left * 100 + '%',
              top: box.top * 100 + '%',
              width: box.width * 100 + '%',
              height: box.height * 100 + '%',
            }"
          ></i>
        </div>
        <details v-if="crop">
          <summary>OCR · {{ rows.length }}</summary>
          <pre>{{ rows.join('\n') || '—' }}</pre>
        </details>
        <label
          >{{ t('Какой предмет или мод должен был определиться?')
          }}<input v-model="expected" maxlength="240"
        /></label>
        <p>
          {{ t('Выделенная область скопируется. Вставь её в черновик GitHub перед публикацией.') }}
        </p>
        <button :disabled="!crop || !expected.trim() || busy" @click="submit">
          {{ t('Скопировать снимок и открыть черновик') }}
        </button>
        <p v-if="error">{{ t('Не удалось открыть отчёт. Попробуй ещё раз.') }}</p>
      </template>
    </div>
  </section>
</template>
<style scoped>
.scan-report {
  margin: 4px 10px;
  color: #acc3cc;
  font-size: 12px;
}
.scan-report > div {
  padding: 10px;
  background: #1a2934;
}
.scan-report p {
  margin: 7px 0;
}
.selection {
  position: relative;
  cursor: crosshair;
  touch-action: none;
  user-select: none;
}
.selection img {
  display: block;
  width: 100%;
  pointer-events: none;
}
.selection i {
  position: absolute;
  border: 2px solid #82dec4;
  background: #82dec41a;
  pointer-events: none;
}
.scan-report input {
  display: block;
  width: 100%;
  box-sizing: border-box;
}
.scan-report pre {
  white-space: pre-wrap;
  max-height: 100px;
  overflow: auto;
}
</style>

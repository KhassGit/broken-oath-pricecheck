<script setup>
import { ref, computed, nextTick, onMounted, onBeforeUnmount } from 'vue';
import { t } from './locale';
const props = defineProps({
  modelValue: { type: [String, Number], default: undefined },
  options: { type: Array, required: true },
  label: { type: String, default: undefined },
  placeholder: { type: String, default: undefined },
  panelMinWidth: { type: Number, default: 210 },
  pinEmptyOption: { type: Boolean, default: false },
});
const emit = defineEmits(['update:modelValue']);
const trigger = ref(null),
  panel = ref(null),
  input = ref(null),
  open = ref(false),
  query = ref(''),
  active = ref(0),
  position = ref({});
const chosen = computed(() => props.options.find((o) => o.value === props.modelValue));
const matches = computed(() =>
  props.options.filter((o) =>
    query.value
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .every((word) => (o.label + ' ' + (o.detail || '')).toLowerCase().includes(word)),
  ),
);
const pinned = computed(() =>
  props.pinEmptyOption ? props.options.find((option) => option.value === '') : undefined,
);
const results = computed(() => matches.value.filter((option) => option !== pinned.value));
const keyboardChoices = computed(() =>
  pinned.value ? [pinned.value, ...results.value] : results.value,
);
function resetActive() {
  // Keep Enter on the first actual search match even when a nonmatching reset is pinned.
  active.value = keyboardChoices.value.indexOf(matches.value[0]);
}
function showActiveResult() {
  panel.value?.querySelector('.choice-results .current')?.scrollIntoView({ block: 'nearest' });
}
function place() {
  if (!open.value) return;
  const r = trigger.value.getBoundingClientRect(),
    width = Math.min(innerWidth - 12, Math.max(props.panelMinWidth, r.width));
  const below = innerHeight - r.bottom - 6,
    above = r.top - 6,
    up = below < 200 && above > below;
  position.value = {
    left: Math.max(6, Math.min(r.left, innerWidth - width - 6)) + 'px',
    width: width + 'px',
    maxHeight: Math.min(300, up ? above : below) + 'px',
    ...(up ? { bottom: innerHeight - r.top + 2 + 'px' } : { top: r.bottom + 2 + 'px' }),
  };
}
async function toggle() {
  if (open.value) {
    open.value = false;
    return;
  }
  query.value = '';
  active.value = Math.max(0, keyboardChoices.value.indexOf(chosen.value));
  open.value = true;
  place();
  await nextTick();
  input.value?.focus({ preventScroll: true });
  showActiveResult();
}
defineExpose({
  openPicker: () => {
    if (!open.value) toggle();
  },
});
function close() {
  open.value = false;
  trigger.value?.focus({ preventScroll: true });
}
function choose(o) {
  if (o) {
    emit('update:modelValue', o.value);
    close();
  }
}
function handleSearchKey(event) {
  if (event.isComposing || event.keyCode === 229) {
    event.stopPropagation();
    return;
  }
  if (event.key === 'Enter') {
    event.preventDefault();
    choose(keyboardChoices.value[active.value]);
  } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    move(event.key === 'ArrowDown' ? 1 : -1);
  }
}
async function move(n) {
  active.value = Math.max(0, Math.min(keyboardChoices.value.length - 1, active.value + n));
  await nextTick();
  showActiveResult();
}
function outside(e) {
  if (open.value && !panel.value?.contains(e.target) && !trigger.value?.contains(e.target))
    open.value = false;
}
onMounted(() => {
  document.addEventListener('pointerdown', outside, true);
  window.addEventListener('resize', place);
  document.addEventListener('scroll', place, true);
});
onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', outside, true);
  window.removeEventListener('resize', place);
  document.removeEventListener('scroll', place, true);
});
</script>
<template>
  <button
    ref="trigger"
    type="button"
    class="choice-trigger"
    :aria-label="label || chosen?.label || placeholder || t('Поиск по названию')"
    aria-haspopup="dialog"
    :aria-expanded="open"
    @click.prevent="toggle"
    @keydown.down.prevent="open || toggle()"
  >
    <img v-if="chosen?.icon" :src="chosen.icon" alt="" /><span
      >{{ chosen?.label || placeholder }} <small>{{ chosen?.detail }}</small></span
    ><i>▾</i></button
  ><Teleport to="body"
    ><div
      v-if="open"
      ref="panel"
      class="choice-panel"
      role="dialog"
      :aria-label="label || chosen?.label || placeholder || t('Поиск по названию')"
      :style="position"
      @keydown.esc.stop.prevent="close"
      @focusout="
        (e) => {
          if (e.relatedTarget && !panel?.contains(e.relatedTarget)) open = false;
        }
      "
    >
      <input
        ref="input"
        v-model="query"
        type="search"
        :placeholder="t('Поиск по названию')"
        :aria-label="t('Поиск по названию')"
        @input="resetActive"
        @keydown="handleSearchKey"
      />
      <button
        v-if="pinned"
        type="button"
        class="choice-pinned"
        :class="{ current: active === 0 }"
        :aria-pressed="pinned.value === modelValue"
        @click="choose(pinned)"
      >
        <img v-if="pinned.icon" :src="pinned.icon" alt="" />
        <span
          >{{ pinned.label }} <small>{{ pinned.detail }}</small></span
        >
      </button>
      <div class="choice-results">
        <button
          v-for="(o, i) in results"
          :key="o.value"
          type="button"
          :class="{ current: i + (pinned ? 1 : 0) === active }"
          :aria-pressed="o.value === modelValue"
          @click="choose(o)"
        >
          <img v-if="o.icon" :src="o.icon" alt="" /><span
            >{{ o.label }} <small>{{ o.detail }}</small></span
          ></button
        ><small v-if="!matches.length">{{ t('Совпадений нет') }}</small>
      </div>
    </div></Teleport
  >
</template>
<style scoped>
.choice-trigger,
.choice-panel button {
  display: flex;
  align-items: center;
  gap: 6px;
  color: #e0e7ef;
  text-align: left;
}
.choice-trigger {
  min-width: 0;
  max-width: 100%;
  background: #202935;
  border: 1px solid #405062;
  border-radius: 4px;
  padding: 5px 8px;
}
.choice-trigger span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.choice-trigger i {
  margin-left: auto;
}
.choice-trigger small,
.choice-panel small {
  color: #acbbca;
}
.choice-panel {
  position: fixed;
  z-index: 100000;
  display: flex;
  flex-direction: column;
  gap: 5px;
  box-sizing: border-box;
  padding: 6px;
  background: #1e2835;
  border: 1px solid #536677;
  border-radius: 5px;
  box-shadow: 0 6px 20px #0008;
}
.choice-panel input {
  width: 100%;
  box-sizing: border-box;
  flex: none;
  border: 1px solid #789d98;
  border-radius: 3px;
  background: #141e28;
  color: white;
  padding: 6px;
}
.choice-results {
  min-height: 0;
  overflow: auto;
}
.choice-panel button {
  background: transparent;
  border: 0;
  width: 100%;
  padding: 6px;
}
.choice-panel .choice-pinned {
  flex: none;
  border-bottom: 1px solid #536677;
}
.choice-panel button span {
  min-width: 0;
  overflow-wrap: anywhere;
}
.choice-panel button.current,
.choice-panel button:hover {
  background: #344654;
}
.choice-panel button[aria-pressed='true'] {
  color: #ace2c8;
}
.choice-panel img,
.choice-trigger img {
  width: 16px;
  height: 16px;
  object-fit: contain;
}
</style>

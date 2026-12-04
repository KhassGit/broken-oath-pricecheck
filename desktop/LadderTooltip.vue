<script setup>
import DropSummary from './DropSummary.vue';
import { t } from './locale';
import drops from './uniqueDrops.json';
import AffixBadge from './AffixBadge.vue';
import { ref, nextTick, onMounted, onUnmounted } from 'vue';
import EntryArt from './guides/EntryArt.vue';
const props = defineProps({ modal: Boolean, hoverable: Boolean });
const emit = defineEmits(['market']);
const entry = ref(null),
  heading = ref(null),
  box = ref(null),
  position = ref({});
let dismissal;
function keepOpen() {
  clearTimeout(dismissal);
}
function deferClose() {
  keepOpen();
  dismissal = setTimeout(close, 180);
}
function page(direction) {
  if (box.value) box.value.scrollTop += direction * box.value.clientHeight;
}
function onScroll(event) {
  if (!props.hoverable || !box.value?.contains(event.target)) close();
}
function close() {
  keepOpen();
  if (props.modal && box.value?.open) box.value.close();
  entry.value = null;
}
async function show(target, data) {
  if (!data) {
    close();
    return;
  }
  keepOpen();
  entry.value = data;
  await nextTick();
  if (!box.value || !target.isConnected) {
    close();
    return;
  }
  if (props.modal) {
    box.value.showModal();
    heading.value.focus();
    return;
  }
  if (props.hoverable) box.value.scrollTop = 0;
  const a = target.getBoundingClientRect(),
    b = box.value.getBoundingClientRect();
  const fitsRight = a.right + 6 + b.width <= innerWidth - 4;
  const fitsLeft = a.left - 6 - b.width >= 4;
  let left = a.left;
  let top = a.top;
  if (fitsRight) left = a.right + 6;
  else if (fitsLeft) left = a.left - b.width - 6;
  else if (innerHeight - a.bottom >= b.height + 10 || innerHeight - a.bottom >= a.top)
    top = a.bottom + 6;
  else top = a.top - b.height - 6;
  position.value = {
    left: Math.max(4, Math.min(left, innerWidth - b.width - 4)) + 'px',
    top: Math.max(4, Math.min(top, innerHeight - b.height - 4)) + 'px',
  };
}
function escape(e) {
  if (e.key === 'Escape') close();
}
onMounted(() => {
  if (props.modal) return;
  window.addEventListener('keydown', escape);
  window.addEventListener('scroll', onScroll, true);
  window.addEventListener('resize', close);
});
onUnmounted(() => {
  keepOpen();
  window.removeEventListener('keydown', escape);
  window.removeEventListener('scroll', onScroll, true);
  window.removeEventListener('resize', close);
});
defineExpose({ close, show, deferClose, page });
</script>
<template>
  <Teleport to="body"
    ><component
      :is="modal ? 'dialog' : 'aside'"
      v-if="entry"
      ref="box"
      class="lad-tip"
      :class="{ unique: entry.unique, hoverable }"
      :style="position"
      :role="modal ? undefined : 'tooltip'"
      :aria-label="modal ? entry.title : undefined"
      @mouseenter="hoverable && keepOpen()"
      @mouseleave="hoverable && deferClose()"
      @close="close"
    >
      <header ref="heading" :tabindex="modal ? -1 : undefined">
        <EntryArt v-if="entry.imageSrc || entry.sprite != null" :entry="entry" />
        <div>
          <strong>{{ entry.title }}</strong><small>{{
            entry.kind || entry.tags?.join(' · ')
          }}</small>
        </div>
      </header>
      <DropSummary :drop="drops[entry.uid]" origin />
      <p v-if="entry.desc">{{ entry.desc }}</p>
      <div v-for="(line, index) in entry.imp" :key="index" class="tooltip-mod">
        <span>{{ line.text ?? line }}</span><span class="badges"
          ><AffixBadge v-for="tag in line.tags" :key="tag" :kind="tag"
        /></span>
      </div>
      <p v-if="(modal || hoverable) && !entry.imp?.length">
        {{ t('В снимке нет данных о модификаторах') }}
      </p>
      <small v-if="entry.usage">{{ entry.usage }}</small>
      <footer v-if="modal">
        <button
          type="button"
          @click="
            emit('market', entry.market);
            close();
          "
        >
          {{ t('Рынок') }}</button><button type="button" @click="close">{{ t('Закрыть') }}</button>
      </footer>
    </component></Teleport
  >
</template>
<style scoped>
.lad-tip {
  position: fixed;
  z-index: 9999;
  pointer-events: none;
  overflow-wrap: anywhere;
  width: min(310px, 90vw);
  box-sizing: border-box;
  max-height: 96vh;
  overflow: hidden;
  padding: 14px;
  background: #14222c;
  color: #dae6ed;
  border: 1px solid #55786f;
  border-radius: 6px;
  box-shadow: 0 6px 22px #0008;
  font-size: 14px;
}
.lad-tip header {
  display: flex;
  align-items: center;
  gap: 12px;
  color: #a6e2d2;
}
.lad-tip strong,
.lad-tip header small {
  display: block;
}
.lad-tip small {
  color: #a6b8c5;
  margin-top: 4px;
}
.lad-tip.unique {
  border-color: #9c7248;
}
.lad-tip.unique strong {
  color: #ffb773;
}
.lad-tip p,
.tooltip-mod {
  margin: 8px 0 0;
  line-height: 1.45;
}
.tooltip-mod {
  color: #b4cfed;
}
.tooltip-mod {
  display: flex;
  align-items: baseline;
  gap: 8px;
  justify-content: space-between;
  border-top: 1px solid #30404b;
  padding-top: 5px;
}
.badges {
  display: flex;
  flex-wrap: wrap;
  justify-content: end;
  gap: 3px;
}
.lad-tip.hoverable,
dialog.lad-tip {
  pointer-events: auto;
  width: min(460px, 94vw);
  max-height: 85vh;
  overscroll-behavior: contain;
  overflow: auto;
}
dialog::backdrop {
  background: #0008;
}
footer {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 12px;
}
</style>

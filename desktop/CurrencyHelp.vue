<script setup>
import { computed, ref, onBeforeUnmount, onMounted, nextTick } from 'vue';
import { coinName, coinIcon } from './marketArt';
import { currencyGuides } from './guides/forgeGuides';
import { translate } from './guides/catalog.mjs';
import { locale } from './locale';
import idols from './guides/idols.json';
const props = defineProps({ coin: { type: String, default: undefined } });
const emit = defineEmits(['read']);
const entry = computed(() => currencyGuides.find((g) => g.id === props.coin));
const recipes = computed(() => [
  ...(entry.value?.related || []),
  ...idols.filter(
    (g) =>
      ((props.coin === 'gloomsilver' || props.coin === 'gold') && g.recipe === 'Idol Binding') ||
      (props.coin === 'core_ember' && g.recipe === 'Idol Filling'),
  ),
]);
const anchor = ref(null),
  panel = ref(null),
  open = ref(false),
  style = ref({});
let timer;
function cancel() {
  clearTimeout(timer);
}
function close() {
  cancel();
  open.value = false;
}
function leave() {
  cancel();
  timer = setTimeout(close, 180);
}
async function show() {
  cancel();
  if (open.value) return;
  open.value = true;
  await nextTick();
  if (!anchor.value || !panel.value) return;
  const r = anchor.value.getBoundingClientRect(),
    h = panel.value.offsetHeight,
    w = panel.value.offsetWidth;
  style.value = {
    left: Math.max(6, Math.min(innerWidth - w - 6, r.left)) + 'px',
    top: Math.max(6, r.bottom + h + 6 <= innerHeight ? r.bottom : r.top - h) + 'px',
  };
}
function outside(e) {
  if (!panel.value?.contains(e.target) && !anchor.value?.contains(e.target)) close();
}
function scroll(e) {
  if (!panel.value?.contains(e.target)) close();
}
function escape(e) {
  if (e.key === 'Escape' && open.value) {
    anchor.value?.focus();
    close();
  }
}
onMounted(() => {
  document.addEventListener('pointerdown', outside);
  document.addEventListener('keydown', escape);
  document.addEventListener('scroll', scroll, true);
  window.addEventListener('resize', close);
});
onBeforeUnmount(() => {
  cancel();
  document.removeEventListener('pointerdown', outside);
  document.removeEventListener('keydown', escape);
  document.removeEventListener('scroll', scroll, true);
  window.removeEventListener('resize', close);
});
</script>
<template>
  <button
    v-if="entry"
    ref="anchor"
    class="coin-help"
    :aria-expanded="open"
    aria-haspopup="dialog"
    @mouseenter="show"
    @mouseleave="leave"
    @focus="show"
    @blur="leave"
    @click="show"
    @keydown.down.prevent="panel?.querySelector('button')?.focus()"
  >
    <img :src="coinIcon(coin)" alt="" />{{ coinName(coin) }}</button
  ><span v-else>{{ coinName(coin) }}</span>
  <Teleport to="body"
    ><div
      v-if="open && entry"
      ref="panel"
      class="currency-tip"
      role="dialog"
      :aria-label="entry.name || entry.title"
      :style="style"
      @mouseenter="cancel"
      @mouseleave="leave"
      @focusin="cancel"
      @focusout="leave"
    >
      <strong>{{ entry.title }}</strong>
      <p>{{ translate(entry.outcome, locale) }}</p>
      <div>
        <button
          v-for="r in recipes"
          :key="r.id || r.recipe"
          @click="
            close();
            emit('read', r);
          "
        >
          {{ r.recipe }} ›</button
        ><button
          v-if="!recipes.length"
          @click="
            close();
            emit('read', entry);
          "
        >
          {{ entry.title }} ›
        </button>
      </div>
    </div></Teleport
  >
</template>
<style scoped>
.coin-help {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: none;
  border: 0;
  color: inherit;
  padding: 2px 0;
  cursor: pointer;
}
.coin-help img {
  width: 18px;
  height: 18px;
  object-fit: contain;
}
.currency-tip {
  position: fixed;
  z-index: 1000;
  width: min(330px, 90vw);
  max-height: min(350px, 60vh);
  overflow: auto;
  background: #202a33;
  color: #eadcc4;
  border: 1px solid #796645;
  border-radius: 6px;
  padding: 12px;
  box-shadow: 0 6px 20px #0008;
}
.currency-tip p {
  margin: 6px 0 10px;
}
.currency-tip button {
  padding: 4px 7px;
  margin: 2px;
  color: #c5e7db;
  background: #283a46;
  border: 1px solid #48616c;
  border-radius: 4px;
  cursor: pointer;
}
</style>

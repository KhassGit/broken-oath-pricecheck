<script setup>
import { modifierScore } from './modifierSearch.mjs';
import { computed, ref, watch, nextTick, onMounted, onUnmounted } from 'vue';
import { t, locale } from './locale';
const props = defineProps({
  options: { type: Array, default: undefined },
  rules: { type: Array, default: undefined },
});
const emit = defineEmits(['pick']);
const query = ref(''),
  active = ref(false),
  kind = ref('');
const types = [
  'Prefix',
  'Suffix',
  'Implicit',
  'Unique',
  'Mythic',
  'Rune',
  'Crafted',
  'Oath',
  'Scar',
  'Riven',
  'Vow',
  'Pseudo',
];
const cursor = ref(0),
  list = ref(null);
const results = computed(() =>
  props.options
    .filter(
      (o) => (!kind.value || kind.value === o.side) && !props.rules.some((r) => r.key === o.key),
    )
    .map((option) => ({
      option,
      score: Math.max(
        modifierScore(option.label, query.value),
        ...(option.aliases || []).map((a) => modifierScore(a, query.value)),
      ),
    }))
    .filter((r) => r.score >= 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        types.indexOf(a.option.side) - types.indexOf(b.option.side) ||
        a.option.label.length - b.option.label.length ||
        a.option.label.localeCompare(b.option.label),
    )
    .map((r) => r.option),
);
watch([query, kind], () => (cursor.value = 0));
async function move(step) {
  active.value = true;
  cursor.value = Math.max(0, Math.min(results.value.length - 1, cursor.value + step));
  await nextTick();
  list.value?.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' });
}
function choose(o) {
  if (o) {
    emit('pick', o);
    query.value = '';
    cursor.value = 0;
    closeFinder();
  }
}
const root = ref(null),
  search = ref(null),
  trigger = ref(null);
const density = ref(1);
async function openFinder() {
  active.value = true;
  await nextTick();
  search.value?.focus({ preventScroll: true });
  const box = root.value.getBoundingClientRect();
  const deficit = Math.max(0, box.bottom - innerHeight + 40);
  if (deficit) window.oath.modRoom(Math.min(deficit, box.height));
  if (box.height > innerHeight * 0.65)
    density.value = Math.max(0.85, Math.min(density.value, (innerHeight * 0.65) / box.height));
  requestAnimationFrame(() => root.value?.scrollIntoView({ block: 'nearest' }));
}
function closeFinder() {
  active.value = false;
  nextTick(() => trigger.value?.focus({ preventScroll: true }));
}
function outside(e) {
  if (!root.value?.contains(e.target)) active.value = false;
}
onMounted(() => document.addEventListener('pointerdown', outside));
onUnmounted(() => document.removeEventListener('pointerdown', outside));
</script>
<template>
  <div
    ref="root"
    class="finder"
    :class="{ opened: active }"
    :style="{ zoom: active ? density : undefined }"
    @focusout="
      (e) => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) active = false;
      }
    "
    @keydown.esc.stop="closeFinder"
  >
    <button v-if="!active" ref="trigger" class="add-filter" @click="openFinder">
      ＋ {{ locale === 'ru' ? 'Добавить мод' : 'Add stat filter' }} ▾
    </button>
    <input
      v-else
      ref="search"
      v-model="query"
      type="search"
      :placeholder="t('Найти мод') + ' · *crit mult'"
      :aria-label="t('Найти мод')"
      @input="active = true"
      @keydown.down.prevent="move(1)"
      @keydown.up.prevent="move(-1)"
      @keydown.enter.prevent="active && choose(results[cursor])"
    />
    <template v-if="active"
      ><div class="kinds">
        <button
          v-for="k in ['', ...types, ...(options.some((o) => o.side === 'Other') ? ['Other'] : [])]"
          :key="k"
          :data-kind="k"
          :aria-pressed="kind === k"
          @click="kind = k"
        >
          {{ k ? t(k) : t('Всего') }}
        </button>
      </div>
      <div class="density" :aria-label="locale === 'ru' ? 'Масштаб списка' : 'List zoom'">
        <button
          type="button"
          :disabled="density <= 0.85"
          :aria-label="locale === 'ru' ? 'Уменьшить масштаб' : 'Zoom out'"
          @click="density = Math.max(0.85, Number((density - 0.05).toFixed(2)))"
        >
          −</button
        ><small>{{ Math.round(density * 100) }}%</small
        ><button
          type="button"
          :disabled="density >= 1"
          :aria-label="locale === 'ru' ? 'Увеличить масштаб' : 'Zoom in'"
          @click="density = Math.min(1, Number((density + 0.05).toFixed(2)))"
        >
          +
        </button>
      </div>
      <div ref="list" class="options" role="listbox">
        <template v-for="(o, i) in results" :key="o.key">
          <strong v-if="!kind && (!i || results[i - 1].side !== o.side)" class="category-title">{{
            t(o.side)
          }}</strong>
          <button role="option" :aria-selected="cursor === i" @click="choose(o)">
            <small :data-kind="o.side">{{ t(o.side) }}</small><span
              >{{ o.label
              }}<small v-if="o.side === 'Rune' && o.aliases?.length">
                · {{ [...new Set(o.aliases)].join(' / ') }}</small
              ></span
            >
          </button></template
        ><small v-if="!results.length">{{
          kind === 'Vow'
            ? t('Номер Vow виден на предмете. В рыночных лотах его нет.')
            : t('Совпадений нет')
        }}</small>
      </div></template
    >
  </div>
</template>
<style scoped>
.finder {
  min-width: 0;
}
.finder input {
  box-sizing: border-box;
  width: 100%;
  padding: 6px 9px;
  background: #121b26;
  border: 1px solid #506270;
  border-radius: 5px;
  color: #e2eaf2;
}
.kinds {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin: 5px 0;
}
.kinds button {
  font-size: 11px;
  padding: 2px 6px;
  border-radius: 4px;
}
.kinds [aria-pressed='true'] {
  background: #36594f;
  color: #c7f4de;
}
.options {
  max-height: min(210px, 24vh);
  overflow: auto;
  background: #16202a;
  border-radius: 5px;
}
.options strong,
.options button {
  display: block;
  padding: 5px 8px;
  text-align: left;
}
.options strong {
  color: #a6c3cb;
  font-size: 11px;
}
.options button {
  width: 100%;
  white-space: normal;
  overflow-wrap: anywhere;
}
.options button:nth-of-type(even) {
  background: #202d39;
}
.options button:hover,
.options button:focus-visible {
  background: #304452;
}
.options button {
  display: grid;
  grid-template-columns: 56px 1fr;
  gap: 8px;
  align-items: baseline;
  padding: 7px 8px;
}
.options button small {
  color: #a3bfbc;
  font-size: 10px;
}
.options [aria-selected='true'] {
  box-shadow: inset 2px 0 #9bcbb9;
  background: #30414c;
}
.finder input:focus-visible {
  outline: 1px solid #9bcbb9;
}
.finder {
  width: 100%;
  border: 1px solid #405463;
  background: #182630;
  box-sizing: border-box;
}
.finder input {
  border: 0;
  border-radius: 0;
}
.add-filter {
  width: 100%;
  background: #22343e;
  padding: 5px;
  text-align: center;
}
.kinds {
  margin: 0;
  padding: 4px;
  background: #1e303a;
}
.finder [data-kind] {
  color: var(--kind, #bed3da);
}
[data-kind='Prefix'] {
  --kind: #9ccae4;
}
[data-kind='Suffix'] {
  --kind: #ceafe2;
}
[data-kind='Implicit'] {
  --kind: #a3bdd8;
}
[data-kind='Unique'] {
  --kind: #f5bb78;
}
[data-kind='Mythic'] {
  --kind: #ff9999;
}
[data-kind='Rune'] {
  --kind: #8be2c1;
}
[data-kind='Crafted'] {
  --kind: #e2c47a;
}
[data-kind='Oath'] {
  --kind: #eed89b;
}
[data-kind='Scar'] {
  --kind: #ef9c99;
}
[data-kind='Riven'] {
  --kind: #d2a2eb;
}
[data-kind='Vow'] {
  --kind: #ffa88f;
}
[data-kind='Pseudo'] {
  --kind: #a3d8db;
}
.density {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 4px;
  padding-inline: 5px;
  background: #1e303a;
}
.density button {
  min-width: 22px;
}
.density button:disabled {
  opacity: 0.45;
}
</style>
<style scoped>
.category-title {
  color: #b7cacb;
  background: #15202a;
  border-bottom: 1px solid #344652;
}
.finder {
  width: 100%;
  border: 1px solid #405463;
  background: #182630;
  box-sizing: border-box;
}
.finder input {
  border: 0;
  border-radius: 0;
}
.add-filter {
  width: 100%;
  background: #22343e;
  padding: 5px;
  text-align: center;
}
.kinds {
  margin: 0;
  padding: 4px;
  background: #1e303a;
}
.finder [data-kind] {
  color: var(--kind, #bed3da);
}
[data-kind='Prefix'] {
  --kind: #9ccae4;
}
[data-kind='Suffix'] {
  --kind: #ceafe2;
}
[data-kind='Implicit'] {
  --kind: #a3bdd8;
}
[data-kind='Unique'] {
  --kind: #f5bb78;
}
[data-kind='Mythic'] {
  --kind: #ff9999;
}
[data-kind='Rune'] {
  --kind: #8be2c1;
}
[data-kind='Crafted'] {
  --kind: #e2c47a;
}
[data-kind='Oath'] {
  --kind: #eed89b;
}
[data-kind='Scar'] {
  --kind: #ef9c99;
}
[data-kind='Riven'] {
  --kind: #d2a2eb;
}
[data-kind='Vow'] {
  --kind: #ffa88f;
}
[data-kind='Pseudo'] {
  --kind: #a3d8db;
}
.density {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 4px;
  padding-inline: 5px;
  background: #1e303a;
}
.density button {
  min-width: 22px;
}
.density button:disabled {
  opacity: 0.45;
}
</style>

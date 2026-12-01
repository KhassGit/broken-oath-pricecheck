<script setup>
import { modifierScore } from './modifierSearch.mjs';
import { computed, ref, watch, nextTick } from 'vue';
import { t } from './locale';
const props = defineProps({ options: Array, rules: Array });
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
    active.value = false;
  }
}
</script>
<template>
  <div
    class="finder"
    @focusout="
      (e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) active = false;
      }
    "
    @keydown.esc.stop="active = false"
  >
    <input
      type="search"
      v-model="query"
      :placeholder="t('Найти мод') + ' · *crit mult'"
      :aria-label="t('Найти мод')"
      @focus="active = true"
      @input="active = true"
      @keydown.down.prevent="move(1)"
      @keydown.up.prevent="move(-1)"
      @keydown.enter.prevent="active && choose(results[cursor])"
    />
    <template v-if="active"
      ><div class="kinds">
        <button
          :key="k"
          v-for="k in ['', ...types, ...(options.some((o) => o.side === 'Other') ? ['Other'] : [])]"
          :aria-pressed="kind === k"
          @click="kind = k"
        >
          {{ k ? t(k) : t('Всего') }}
        </button>
      </div>
      <div class="options" ref="list" role="listbox">
        <template v-for="(o, i) in results" :key="o.key">
          <strong v-if="!kind && (!i || results[i - 1].side !== o.side)" class="category-title">{{
            t(o.side)
          }}</strong>
          <button role="option" :aria-selected="cursor === i" @click="choose(o)">
            <small>{{ t(o.side) }}</small><span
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
</style>
<style scoped>
.category-title {
  color: #b7cacb;
  background: #15202a;
  border-bottom: 1px solid #344652;
}
</style>

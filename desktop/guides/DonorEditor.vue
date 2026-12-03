<script setup>
import { computed, ref } from 'vue';
import SearchChoice from '../SearchChoice.vue';

import { locale } from '../locale';
import { translate } from './catalog.mjs';
const msg = (s) => translate(s, locale.value);
const rows = defineModel({ type: Array, required: true });
const props = defineProps({
  locked: Boolean,
  mods: { type: Array, default: undefined },
  title: { type: String, default: undefined },
  limit: { type: Number, default: 6 },
  sideLimit: { type: Number, default: 3 },
});
const selection = ref('');
function detail(m) {
  if (m.id !== 'es_global' && !m.id.startsWith('es_local')) return m.side;
  const scope = m.key[3] ? msg('Item ES|ЭЩ предмета') : msg('Character ES|ЭЩ персонажа');
  return [m.side, scope, 'T1 ' + m.tiers[1].slice(0, 2).join('–')].join(' · ');
}
const options = computed(() =>
  props.mods
    .filter(
      (m) =>
        rows.value.length < props.limit &&
        !rows.value.some((r) => r.group === m.group) &&
        rows.value.filter((r) => r.side === m.side).length < props.sideLimit,
    )
    .map((m) => ({ value: m.id, label: m.label, detail: detail(m) })),
);
function add(id) {
  const m = props.mods.find((m) => m.id === id);
  if (!m || !options.value.some((o) => o.value === id)) return;
  rows.value.push({
    ...m,
    tier: Number(Object.keys(m.tiers).find((k) => Number(k) > 0) ?? 0),
    roll:
      Object.values(m.tiers).find((_, i) => Number(Object.keys(m.tiers)[i]) > 0)?.[1] ??
      Object.values(m.tiers)[0][1],
    roll2: Object.values(m.tiers).find((_, i) => Number(Object.keys(m.tiers)[i]) > 0)?.[3] ?? 0,
  });
}
function fill() {
  while (options.value.length && rows.value.length < 6)
    add(options.value[Math.floor(Math.random() * options.value.length)].value);
}
</script>
<template>
  <fieldset :disabled="locked" class="donor">
    <legend>{{ title }}</legend>
    <div class="controls">
      <SearchChoice
        :panel-min-width="480"
        :model-value="selection"
        :options="options"
        :placeholder="msg('Add modifier|Добавить мод|添加词缀|옵션 추가')"
        @update:model-value="add"
      /><button type="button" :disabled="!options.length" @click="fill">
        {{ msg('Fill empty affixes|Заполнить свободные моды|填充空词缀|빈 옵션 채우기') }}
      </button>
    </div>
    <div v-for="(row, i) in rows" :key="row.id" class="affix">
      <span
        >{{ row.label.replace('X', row.roll).replace('Y', row.roll2) }}
        <small>{{ detail(row) }}</small></span
      ><select
        v-model.number="row.tier"
        aria-label="Tier"
        @change="
          row.roll = row.tiers[row.tier][1];
          row.roll2 = row.tiers[row.tier][3];
        "
      >
        <option v-for="(range, tier) in row.tiers" :key="tier" :value="Number(tier)">
          T{{ tier }} [{{ range.slice(0, 2).join('–') }}]
        </option></select
      ><input
        v-model.number="row.roll"
        type="number"
        aria-label="Roll"
        :min="row.tiers[row.tier][0]"
        :max="row.tiers[row.tier][1]"
        @change="
          row.roll = Math.min(
            row.tiers[row.tier][1],
            Math.max(row.tiers[row.tier][0], Number(row.roll)),
          )
        "
      /><input
        v-if="row.label.includes('Y')"
        v-model.number="row.roll2"
        aria-label="Second roll"
        type="number"
        :min="row.tiers[row.tier][2]"
        :max="row.tiers[row.tier][3]"
        @change="
          row.roll2 = Math.max(
            row.tiers[row.tier][2],
            Math.min(row.tiers[row.tier][3], Number(row.roll2)),
          )
        "
      /><button aria-label="Remove modifier" @click="rows.splice(i, 1)">×</button>
    </div>
  </fieldset>
</template>
<style scoped>
.donor {
  border: 1px solid #57626c;
  padding: 12px;
  border-radius: 6px;
  margin: 12px 0;
}
.controls,
.affix {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.affix {
  margin-top: 8px;
}
.affix span {
  flex: 1;
  min-width: 145px;
}
.affix small {
  color: #acbac7;
}
.affix input {
  width: 64px;
}
.affix input,
.affix select {
  background: #15202b;
  color: inherit;
  border: 1px solid #465967;
  border-radius: 4px;
  padding: 4px;
}
</style>

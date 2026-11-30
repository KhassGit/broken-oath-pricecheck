<script setup>
import { computed, ref } from 'vue';
import SearchChoice from '../SearchChoice.vue';
import mods from './helmetDonor.json';
import { locale } from '../locale';
import { translate } from './catalog.mjs';
const msg = (s) => translate(s, locale.value);
const rows = defineModel({ type: Array, required: true });
defineProps({ locked: Boolean });
const selection = ref('');
const options = computed(() =>
  mods
    .filter(
      (m) =>
        !rows.value.some((r) => r.group === m.group) &&
        rows.value.filter((r) => r.side === m.side).length < 3,
    )
    .map((m) => ({ value: m.id, label: m.label, detail: m.side })),
);
function add(id) {
  const m = mods.find((m) => m.id === id);
  if (!m || !options.value.some((o) => o.value === id)) return;
  rows.value.push({ ...m, tier: 1, roll: m.tiers[1][1] });
}
function fill() {
  while (options.value.length && rows.value.length < 6)
    add(options.value[Math.floor(Math.random() * options.value.length)].value);
}
</script>
<template>
  <fieldset :disabled="locked" class="donor">
    <legend>{{ msg('Rare donor|Редкий донор|稀有供体|희귀 재료') }} · Runed Circlet</legend>
    <div class="controls">
      <SearchChoice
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
        >{{ row.label.replace('X', row.roll) }} <small>{{ row.side }}</small></span
      ><select
        v-model.number="row.tier"
        aria-label="Tier"
        @change="row.roll = row.tiers[row.tier][1]"
      >
        <option v-for="(range, tier) in row.tiers" :key="tier" :value="Number(tier)">
          T{{ tier }} [{{ range.join('–') }}]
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

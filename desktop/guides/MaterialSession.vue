<script setup>
import CubeTray from './CubeTray.vue';
import { computed, ref, watch } from 'vue';
import runes from './runeLadder.json';
import data from './cubeItems.json';
import SearchChoice from '../SearchChoice.vue';
import { materialOutcomes } from './materialCraft.mjs';
import { locale } from '../locale';
import { translate } from './catalog.mjs';
const props = defineProps({
  guide: { type: Object, default: undefined },
  recipes: { type: Array, default: undefined },
});
const msg = (s) => translate(s, locale.value);
const selected = ref(props.guide.id),
  name = ref(''),
  chosen = ref(runes.find((x) => x.tier === 6)?.name),
  spent = ref({}),
  stock = ref({}),
  history = ref([]),
  last = ref('');
const options = (xs) => xs.map((x) => ({ value: x.name, label: x.name }));
const recipe = computed(() => props.recipes.find((r) => r.id === selected.value));
const inputs = computed(() => {
  const r = recipe.value;
  const pool = r.op.startsWith('Jewel') ? data.jewels : runes;
  return pool.filter(
    (x) =>
      x.tier >= (r.rules.MinTier || 1) &&
      x.tier <= (r.op === 'RuneBreak' ? 5 : r.op === 'RuneSet' ? 1 : r.rules.MaxTier || 6),
  );
});
watch(
  inputs,
  (list) => {
    if (!list.some((x) => x.name === name.value)) name.value = list[0]?.name || '';
  },
  { immediate: true },
);
const input = computed(() => inputs.value.find((x) => x.name === name.value));
const outcomes = computed(() =>
  materialOutcomes(recipe.value, input.value, runes, data.jewels, chosen.value),
);
const materialBill = computed(() => {
  const r = recipe.value;
  if (!input.value) return {};
  const ingredients =
    r.op === 'RuneSet'
      ? Object.fromEntries(runes.filter((x) => x.tier === 1).map((x) => [x.name, 1]))
      : r.op === 'JewelPrism'
        ? Object.fromEntries(
            data.jewels
              .filter(
                (x) =>
                  x.tier === input.value.tier && ['Storm', 'Ember', 'Frost'].includes(x.family),
              )
              .map((x) => [x.name, 1]),
          )
        : { [name.value]: r.op === 'JewelSplit' ? 1 : r.rules.Count || 1 };
  if (r.rules.Jewels) ingredients['Jewel · tier ≥ ' + r.rules.JewelTier] = r.rules.Jewels;
  if (r.rules.Runes) ingredients['Rune · tier ≥ ' + r.rules.RuneTier] = r.rules.Runes;
  return ingredients;
});
function apply() {
  const r = recipe.value;
  const out = outcomes.value[Math.floor(Math.random() * outcomes.value.length)];
  if (!out) return;
  for (const [id, n] of Object.entries(materialBill.value)) {
    const used = Math.min(n, stock.value[id] || 0);
    stock.value[id] = (stock.value[id] || 0) - used;
    if (n > used) spent.value[id] = (spent.value[id] || 0) + n - used;
  }
  const count = ['RuneBreak', 'JewelSplit'].includes(r.op) ? 2 : 1;
  stock.value[out.name] = (stock.value[out.name] || 0) + count;
  last.value = out.name;
  history.value.push(r.recipe + ' → ' + count + ' × ' + out.name);
  if (inputs.value.some((x) => x.name === out.name)) name.value = out.name;
}
</script>
<template>
  <article class="mat">
    <CubeTray
      :recipe="recipe.recipe"
      :entries="Object.entries(materialBill).map(([name, count]) => ({ name, count }))"
    />
    <SearchChoice
      v-model="selected"
      :options="recipes.map((r) => ({ value: r.id, label: r.recipe }))"
    />
    <p>{{ recipe.ingredients }}</p>
    <SearchChoice v-model="name" :options="options(inputs)" /><SearchChoice
      v-if="recipe.op === 'RedTurn'"
      v-model="chosen"
      :options="options(runes.filter((x) => x.tier === 6))"
    />
    <p>{{ recipe.outcome }}</p>
    <p v-if="outcomes.length === 1">100% · {{ outcomes[0].name }}</p>
    <details v-else>
      <summary>{{ msg('Possible results|Возможные результаты') }} · {{ outcomes.length }}</summary>
      {{ outcomes.map((x) => x.name).join(', ') }}
      <p>
        {{
          msg(
            'Individual game weights unverified. Practice draws use equal weights.|Игровые веса не подтверждены. Учебный бросок равновероятный.',
          )
        }}
      </p>
    </details>
    <button class="ui-primary" :disabled="!outcomes.length" @click="apply">
      {{ msg('Apply recipe|Применить рецепт') }}
    </button>
    <p aria-live="polite">{{ last }}</p>
    <template v-if="history.length"
      ><h3>{{ msg('Materials supplied|Внесено материалов') }}</h3>
      <span v-for="(n, id) in spent" :key="id">{{ n }} × {{ id }}&#x3000;</span>
      <h3>{{ msg('Remaining products|Остаток продуктов') }}</h3>
      <span v-for="(n, id) in stock" :key="id"
        ><template v-if="n">{{ n }} × {{ id }}&#x3000;</template></span
      >
      <ol>
        <li v-for="(step, index) in history" :key="index">{{ step }}</li>
      </ol></template
    >
  </article>
</template>
<style scoped>
.mat {
  padding: 18px;
  border: 1px solid #495d6a;
  border-radius: 8px;
}
.mat button {
  padding: 6px;
  color: inherit;
  background: #263846;
  border: 1px solid #526475;
  border-radius: 4px;
}
</style>

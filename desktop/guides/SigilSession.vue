<script setup>
import recipes from './cubeReference.json';
import CubeTray from './CubeTray.vue';
import { computed, ref, watch } from 'vue';
const props = defineProps({ guide: { type: Object, default: undefined } });
const source = ref('Tier III sigils'),
  level = ref(100),
  log = ref([]);
watch(
  () => props.guide,
  (g) => {
    source.value = g.op === 'SigilBind' ? 'Tier III sigils' : 'Unique Sigil';
    log.value = [];
  },
  { immediate: true },
);
const current = computed(() => log.value.at(-1)?.result || source.value);
const binding = computed(() => current.value.includes('sigils'));
const cap = computed(() =>
  level.value >= 180 ? 3 : level.value >= 140 ? 2 : level.value >= 100 ? 1 : 0,
);
const recipe = computed(() =>
  recipes.find((r) => r.op === (binding.value ? 'SigilBind' : 'OathBind')),
);
const previous = computed(() => Number(current.value.match(/Oath Sigil T(\d)/)?.[1] || 0));
const possible = computed(() =>
  binding.value
    ? ['Unique Sigil']
    : previous.value
      ? previous.value < 3
        ? ['Oath Sigil T' + (previous.value + 1)]
        : []
      : Array.from({ length: cap.value }, (_, i) => 'Oath Sigil T' + (i + 1)),
);
function apply() {
  if (!possible.value.length) return;
  log.value.push({
    result: possible.value[Math.floor(Math.random() * possible.value.length)],
    runes: binding.value ? 1 : 2,
    sigils: binding.value ? 3 : 0,
  });
}
</script>
<template>
  <article class="record sigil-session">
    <CubeTray
      :recipe="binding ? 'Sigil Binding' : 'Oath Binding'"
      :entries="[
        { name: current, count: binding ? 3 : 1 },
        { name: 'Red rune', count: binding ? 1 : 2 },
      ]"
      ><p>{{ recipe?.outcome }}</p></CubeTray
    >
    <div class="sigil-fields">
      <label
        >Starting sigils
        <select v-model="source" :disabled="log.length">
          <option
            v-for="s in [
              'Tier III sigils',
              'Tier IV sigils',
              'Unique Sigil',
              'Oath Sigil T1',
              'Oath Sigil T2',
            ]"
            :key="s"
          >
            {{ s }}
          </option>
        </select></label
      >
      <label>Best Rupture Level <input v-model.number="level" type="number" min="0" /></label>
    </div>
    <p class="result">
      <strong>Result</strong> · {{ possible.join(' / ') || 'No eligible output' }}
    </p>
    <p v-if="possible.length > 1">
      Tier weights unknown. This practice roll samples the eligible tiers equally.
    </p>
    <div class="sigil-actions">
      <button class="ui-primary" :disabled="!possible.length" @click="apply">Apply recipe</button>
      <button :disabled="!log.length" @click="log.pop()">Undo</button>
    </div>
    <p v-if="log.length">Red runes spent · {{ log.reduce((n, r) => n + r.runes, 0) }}</p>
    <ol>
      <li v-for="(r, i) in log" :key="i">{{ r.result }}</li>
    </ol>
  </article>
</template>

<style scoped>
.sigil-session {
  display: grid;
  gap: 12px;
}
.sigil-session :deep(.cube-tray),
.sigil-session p {
  margin: 0;
}
.sigil-fields,
.sigil-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 16px;
}
.sigil-fields label {
  display: grid;
  gap: 4px;
}
.sigil-fields input,
.sigil-fields select,
.sigil-actions button {
  padding: 5px 10px;
  border: 1px solid #405563;
  border-radius: 4px;
}
.sigil-fields input,
.sigil-fields select {
  background: #162630;
  color: inherit;
}
.sigil-fields input {
  width: 9em;
}
.result {
  padding: 8px 12px;
  border-left: 2px solid #81c7b1;
  background: #20333d;
}
</style>

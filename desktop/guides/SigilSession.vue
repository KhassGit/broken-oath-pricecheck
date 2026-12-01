<script setup>
import CubeTray from './CubeTray.vue';
import { computed, ref, watch } from 'vue';
const props = defineProps({ guide: Object });
const source = ref('Tier III sigils'),
  level = ref(100),
  log = ref([]),
  sampled = ref(false);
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
  <article class="record">
    <CubeTray
      :recipe="binding ? 'Sigil Binding' : 'Oath Binding'"
      :entries="[
        { name: current, count: binding ? 3 : 1 },
        { name: 'Red rune', count: binding ? 1 : 2 },
      ]"
    />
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
        >
          {{ s }}
        </option>
      </select></label
    >
    <label>Best Rupture Level <input v-model.number="level" type="number" min="0" /></label>
    <p>{{ current }} → {{ possible.join(' / ') || 'No eligible output' }}</p>
    <p v-if="possible.length > 1">
      Tier weights unknown. This practice roll samples the eligible tiers equally.
    </p>
    <p>Recipe cost · {{ binding ? '3 sigils + 1 red rune' : '1 sigil + 2 red runes' }}</p>
    <button class="ui-primary" :disabled="!possible.length" @click="apply">Apply recipe</button>
    <button :disabled="!log.length" @click="log.pop()">Undo</button>
    <p v-if="log.length">Red runes spent · {{ log.reduce((n, r) => n + r.runes, 0) }}</p>
    <ol>
      <li v-for="(r, i) in log" :key="i">{{ r.result }}</li>
    </ol>
  </article>
</template>

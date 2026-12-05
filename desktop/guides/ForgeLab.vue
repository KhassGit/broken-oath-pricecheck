<script setup>
import ItemArtwork from '../ItemArtwork.vue';
import { computed, ref, watch } from 'vue';
import data from './cubeItems.json';
import SearchChoice from '../SearchChoice.vue';
import { fits } from './cubeCraft.mjs';
import { locale } from '../locale';
import { translate } from './catalog.mjs';
import { coinName, coinIcon, itemIcon } from '../marketArt.js';
const props = defineProps({ guide: { type: Object, default: undefined } });
const msg = (s) => translate(s, locale.value);
const id = computed(() => props.guide.id),
  riven = computed(() => id.value === 'forge_rivenstone'),
  socket = computed(() => id.value === 'forge_socket');
const bases = computed(() =>
  data.bases.filter((b) => {
    if (riven.value) return data.mods.some((m) => m.tiers[0] && fits(m, b));
    if (socket.value) return ['Weapon', 'Chest', 'Helm', 'Shield'].some((t) => b.tags.includes(t));
    return id.value.endsWith('whet')
      ? b.tags.includes('Weapon')
      : b.tags.some((t) => ['Helm', 'Chest', 'Gloves', 'Boots', 'Shield'].includes(t));
  }),
);
const baseId = ref(''),
  modId = ref(''),
  rarity = ref('Rare'),
  current = ref(0),
  result = ref(null);
const base = computed(() => bases.value.find((b) => b.id === baseId.value));
const mods = computed(() =>
  data.mods.filter((m) => base.value && m.tiers[0] && fits(m, base.value)),
);
watch(
  id,
  () => {
    baseId.value = bases.value[0]?.id;
    rarity.value = 'Rare';
    current.value = 0;
  },
  { immediate: true },
);
watch(
  base,
  () => {
    modId.value = mods.value[0]?.id;
  },
  { immediate: true },
);
const mod = computed(() => mods.value.find((m) => m.id === modId.value));
const step = computed(() =>
  socket.value ? 1 : { Normal: 5, Magic: 2, Rare: 1, Unique: 1 }[rarity.value],
);
const cap = computed(() => (socket.value ? (rarity.value === 'Magic' ? 2 : 1) : 20));
const ready = computed(() =>
  riven.value
    ? !!mod.value
    : Number.isInteger(current.value) && current.value >= 0 && current.value < cap.value,
);
watch([id, baseId, modId, rarity, current], () => (result.value = null));
function apply() {
  if (!ready.value) return;
  if (riven.value) {
    const [lo, hi] = mod.value.tiers[0];
    const scale = 10 ** Math.max(...[lo, hi].map((x) => (String(x).split('.')[1] || '').length));
    const roll =
      (Math.round(lo * scale) +
        Math.floor(Math.random() * (Math.round(hi * scale) - Math.round(lo * scale) + 1))) /
      scale;
    const bounds = mod.value.tiers[0];
    const second = bounds[2] + Math.floor(Math.random() * (bounds[3] - bounds[2] + 1));
    result.value = 'T0 · ' + mod.value.label.replace('X', roll).replace('Y', second);
  } else
    result.value =
      current.value +
      ' → ' +
      Math.min(cap.value, current.value + step.value) +
      (socket.value ? ' sockets' : '%');
}
</script>
<template>
  <article class="lab">
    <h1>{{ guide.recipe }}</h1>
    <p>{{ msg(guide.outcome) }}</p>
    <div class="fields">
      <label
        >{{ msg('Base|База')
        }}<SearchChoice
          v-model="baseId"
          :options="bases.map((b) => ({ value: b.id, label: b.name }))"
      /></label>
      <label v-if="riven"
        >T1<SearchChoice
          v-model="modId"
          :options="mods.map((m) => ({ value: m.id, label: m.label }))" /></label
      ><template v-else
        ><label
          >{{ msg('Rarity|Редкость')
          }}<select v-model="rarity">
            <option
              v-for="r in socket ? ['Magic', 'Rare'] : ['Normal', 'Magic', 'Rare', 'Unique']"
              :key="r"
            >
              {{ r }}
            </option>
          </select></label
        ><label
          >{{
            socket ? msg('Current sockets|Сейчас гнёзд') : msg('Current quality|Текущее качество')
          }}<input v-model.number="current" type="number" min="0" :max="cap" /></label
      ></template>
    </div>
    <p v-if="riven && mod">
      T0 · [{{ mod.tiers[0].slice(0, 2).join('–') }}]<template v-if="mod.label.includes('Y')">
        [{{ mod.tiers[0].slice(2, 4).join('–') }}]</template
      >
    </p>
    <div class="cost">
      <ItemArtwork v-if="base" :src="itemIcon(base.id)" /><span>{{ base?.name }}</span
      ><span v-for="[c, n] in guide.costs" :key="c"
        ><img :src="coinIcon(c)" alt="" /> {{ n }} {{ coinName(c) }}</span
      >
    </div>
    <p>Forge Potential · {{ [...new Set(guide.potential)].join('–') }}</p>
    <button class="ui-primary" :disabled="!ready" @click="apply">
      {{ msg('Simulate|Симулировать|模拟|시뮬레이션') }}
    </button>
    <p aria-live="polite">{{ result }}</p>
  </article>
</template>
<style scoped>
.lab {
  padding: 20px;
  background: #1a2934;
  border: 1px solid #495d6a;
  border-radius: 8px;
}
.fields,
.cost,
.cost span {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.fields label {
  display: grid;
  gap: 4px;
}
.fields input {
  width: 80px;
}
.cost {
  margin: 16px 0;
}
.cost img {
  width: 28px;
  height: 28px;
  object-fit: contain;
}
.lab button,
.lab select,
.lab input {
  background: #263846;
  color: inherit;
  padding: 5px;
  border: 1px solid #526475;
  border-radius: 4px;
}
</style>

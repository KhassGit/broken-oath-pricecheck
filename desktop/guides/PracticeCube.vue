<script setup>
import vowRules from './vowRulesData.mjs';
import CubeTray from './CubeTray.vue';
import { computed, ref, watch } from 'vue';
import SearchChoice from '../SearchChoice.vue';
import DonorEditor from './DonorEditor.vue';
import data from './cubeItems.json';
import { itemIcon } from '../marketArt.js';
import { practices } from './practice.mjs';
import { fits, poolsFor, simulateCraft } from './cubeCraft.mjs';
import { locale } from '../locale';
import { translate } from './catalog.mjs';
const itemPicker = ref(null),
  donorPicker = ref(null),
  materialPickers = new Map();
const props = defineProps({ guide: { type: Object, default: undefined } });
const recipe = props.guide.recipe,
  groups = practices[recipe];
const msg = (s) => translate(s, locale.value);
const isIdol = props.guide.category === 'idols',
  red = props.guide.category === 'uniques',
  materialOnly = props.guide.category === 'materials';
const vow = recipe === 'Vowbinding: a Vow',
  mark = recipe === 'Vowbinding: the Mark',
  binding = recipe === 'Idol Binding';
const hasDonor = vow || binding,
  hasRows = !materialOnly && !red && recipe !== 'Family Imbuing';
const bases = new Map(data.bases.map((b) => [b.id, b]));
const options = (a) => a.map((x) => ({ value: x.id ?? x.name, label: x.name }));
const compatibleMark = (a, b) =>
  a.tags.includes('CoreTouched') &&
  a.kind === b.kind &&
  a.slot === b.slot &&
  (!['Helm', 'Chest', 'Gloves', 'Boots'].includes(b.slot) ||
    ['Armour', 'Evasion', 'EnergyShield'].every((t) => a.tags.includes(t) === b.tags.includes(t)));
const redOptions = red
  ? data.uniques.filter((u) => {
      const b = bases.get(u.base);
      return (
        b &&
        (mark
          ? data.bases.some((a) => compatibleMark(a, b))
          : recipe === 'Red Reawakening'
            ? u.lines.some((l) => l.lo !== l.hi)
            : data.mods.some((m) => fits(m, b)))
      );
    })
  : [];
const allowed = data.bases.filter((b) =>
  isIdol
    ? b.slot === 'Idol'
    : !['Idol', 'DwarvenRune'].includes(b.slot) &&
      (recipe !== 'Socket Boring' ||
        b.tags.some((t) => ['Weapon', 'Chest', 'Helm', 'Shield'].includes(t))),
);
const selected = ref(
  red ? (redOptions.find((u) => u.name === 'Dreadcrown') ?? redOptions[0])?.id : allowed[0]?.id,
);
const unique = computed(() => redOptions.find((u) => u.id === selected.value));
const base = computed(() => bases.get(unique.value?.base ?? selected.value));
const vowNumber = ref(1);
const level = ref(84),
  rows = ref([]),
  donors = ref([]),
  values = ref([]),
  result = ref(null),
  odds = ref(''),
  target = ref(''),
  donorId = ref(''),
  markId = ref('');
const donorBases = computed(() =>
  data.bases.filter(
    (b) => b.slot === base.value.slot && (!isIdol || b.tags.join() === base.value.tags.join()),
  ),
);
const marks = computed(() => data.bases.filter((b) => compatibleMark(b, base.value)));
function catalogue(b) {
  if (!b) return [];
  return data.mods
    .filter((m) => fits(m, b))
    .map((m) => ({
      ...m,
      tiers: Object.fromEntries(Object.entries(m.tiers).filter(([, t]) => t[4] <= level.value)),
    }))
    .filter((m) => Object.keys(m.tiers).length);
}
const mods = computed(() => catalogue(base.value)),
  donorMods = computed(() => catalogue(bases.get(donorId.value))),
  pools = computed(() => poolsFor(mods.value));
watch(
  [selected, level],
  () => {
    rows.value = [];
    donors.value = [];
    values.value = unique.value?.lines.map((l) => l.hi) ?? [];
    donorId.value = base.value?.id;
    markId.value = mark ? marks.value[0]?.id : '';
    target.value = '';
  },
  { immediate: true },
);
watch(donorId, () => (donors.value = []));
const grades = ['rough', 'cut', 'faceted', 'radiant'],
  ranks = ['rI', 'rII', 'rIII', 'rIV', 'rV'];
const materials = groups
  .filter((g) => g.choices.some((c) => grades.includes(c) || ranks.includes(c) || c === 'embers'))
  .map((g) => {
    const jewels = g.choices.some((c) => grades.includes(c)),
      runes = g.choices.some((c) => ranks.includes(c));
    const list = jewels
      ? data.jewels.filter((j) => g.choices.includes(grades[j.tier - 1]))
      : runes
        ? data.runes.filter(
            (r) => g.choices.includes(ranks[r.tier - 1]) || ((vow || mark) && r.tier > 5),
          )
        : [{ name: 'Core Ember' }];
    return { list, count: g.count, jewels, runes };
  });
const ingredients = ref(materials.map((g) => g.list[0].name));
watch(vowNumber, (n) => {
  const i = materials.findIndex((g) => g.runes);
  if (i >= 0) ingredients.value[i] = materials[i].list.find((x) => x.tier >= (n > 1 ? 6 : 5)).name;
});
const inputs = computed(() =>
  materials.map((g, i) => g.list.find((x) => x.name === ingredients.value[i])),
);
const jewel = computed(() => inputs.value.find((x) => x.family));
const material = computed(() => inputs.value[0]);
const product = computed(
  () =>
    data.jewels.find((j) => j.family === jewel.value?.family && j.tier === jewel.value.tier + 1)
      ?.name,
);
const magic = ref(true);
const magicInput = computed(
  () =>
    ['Restring', 'Family Infusing', 'Awakening'].includes(recipe) ||
    (['Idol Binding', 'Idol Tempering', 'Socket Boring'].includes(recipe) && magic.value),
);
const limit = computed(() =>
  recipe === 'Family Infusing' ? 1 : magicInput.value ? 2 : recipe === 'Idol Filling' ? 5 : 6,
);
const ctx = computed(() => ({
  recipe,
  vowNumber: vowNumber.value,
  mods: mods.value,
  pools: pools.value,
  rows: rows.value,
  donors: donors.value,
  level: level.value,
  family: jewel.value?.family,
  unique: unique.value,
  uniqueLines: unique.value?.lines.map((l, i) => ({
    id: String(i),
    text: l.label.replace(/\bX\b/g, values.value[i]),
  })),
  marked: bases.get(markId.value),
  material: material.value,
  product: product.value,
  jewels: data.jewels,
}));
const ready = computed(
  () =>
    (!hasDonor || donors.value.length) &&
    (!hasRows || rows.value.length) &&
    (!mark || markId.value),
);
const targetOptions = computed(() =>
  mark
    ? [{ value: 'mark', label: bases.get(markId.value)?.name || 'Mark' }]
    : recipe === 'Socket Boring'
      ? [
          { value: 'socket', label: '+1 socket' },
          ...mods.value.map((m) => ({ value: m.id, label: m.label })),
        ]
      : recipe === 'Rune Pressing'
        ? options(data.jewels.filter((j) => j.tier === material.value.tier + 1))
        : recipe === 'Jewel Polishing'
          ? [{ value: product.value, label: product.value }]
          : recipe === 'Red Reawakening'
            ? unique.value.lines.map((l, i) => ({ value: String(i), label: l.label }))
            : mods.value.map((m) => ({ value: m.id, label: m.label })),
);
const targetRoll = ref(null);
watch(
  [ctx, target, targetRoll, magic],
  () => {
    odds.value = '';
    result.value = null;
  },
  { deep: true },
);
function trial() {
  result.value = simulateCraft(ctx.value);
}
function measure() {
  let successes = 0;
  const n = 1000;
  for (let i = 0; i < n; i++) {
    const r = simulateCraft(ctx.value);
    if (r.error === 'tie') {
      odds.value = msg('Tie-break unknown|Правило выбора при равном тире неизвестно');
      return;
    }
    if (
      !r.error &&
      ((mark && target.value === 'mark') ||
        (recipe === 'Socket Boring' && target.value === 'socket'))
    ) {
      successes++;
      continue;
    }
    if (
      !r.error &&
      r.lines.some(
        (l) =>
          l.id === target.value &&
          (targetRoll.value == null ||
            targetRoll.value === '' ||
            Number(l.text.match(/[-+]?\d+(?:\.\d+)?/)?.[0]) >= targetRoll.value),
      )
    )
      successes++;
  }
  odds.value = successes + ' / ' + n + ' · ≈ ' + ((successes / n) * 100).toFixed(1) + '%';
}
</script>
<template>
  <section class="practice">
    <CubeTray
      :recipe="recipe"
      :entries="[
        ...(!materialOnly
          ? [
              {
                name: unique?.name || base.name,
                icon: itemIcon(base.id, unique?.id),
                choose: () => itemPicker?.openPicker(),
              },
            ]
          : []),
        ...(hasDonor && bases.get(donorId)
          ? [
              {
                name: bases.get(donorId).name,
                icon: itemIcon(donorId),
                choose: () => donorPicker?.openPicker(),
              },
            ]
          : []),
        ...materials.map((g, i) => ({
          name: ingredients[i],
          choose: () => materialPickers.get(i)?.openPicker(),
          count: vow && g.runes ? vowRules.Runes[vowNumber - 1] : g.count,
          icon: g.runes ? './market-art/i_rune_gebo_r64.webp' : '',
        })),
      ]"
    />
    <div class="setup">
      <label v-if="!materialOnly"
        >{{ msg('Item|Предмет')
        }}<SearchChoice
          ref="itemPicker"
          v-model="selected"
          :options="options(red ? redOptions : allowed)"
      /></label>
      <label v-if="!materialOnly"
        >ilvl<input type="number" v-model.number="level" min="1" max="100"
      /></label>
      <label v-if="['Idol Tempering', 'Idol Binding', 'Socket Boring'].includes(recipe)"
        >{{ msg('Rarity|Редкость')
        }}<select v-model="magic" @change="rows = []">
          <option :value="true">Magic</option>
          <option :value="false">Rare</option>
        </select></label
      >
      <label v-if="vow"
        >Vow<select v-model.number="vowNumber">
          <option v-for="(share, i) in vowRules.Shares" :key="i" :value="i + 1">
            {{ i + 1 }} · {{ Math.round(share * 100) }}%
          </option>
        </select></label
      >
      <label v-if="hasDonor"
        >{{ msg('Donor|Донор')
        }}<SearchChoice ref="donorPicker" v-model="donorId" :options="options(donorBases)"
      /></label>
      <label v-if="mark"
        >Core Touched<SearchChoice v-model="markId" :options="options(marks)"
      /></label>
      <label v-for="(g, i) in materials" :key="i"
        >{{ vow && g.runes ? vowRules.Runes[vowNumber - 1] : g.count }} ×
        {{ g.jewels ? msg('Jewel|Самоцвет') : g.runes ? msg('Rune|Руна') : 'Core Ember'
        }}<SearchChoice
          :ref="(el) => (el ? materialPickers.set(i, el) : materialPickers.delete(i))"
          v-model="ingredients[i]"
          :options="
            (vow && vowNumber > 1 && g.runes ? g.list.filter((x) => x.tier >= 6) : g.list).map(
              (x) => ({ value: x.name, label: x.name }),
            )
          "
      /></label>
    </div>
    <div v-if="unique" class="unique">
      <strong>{{ unique.name }}</strong><label v-for="(l, i) in unique.lines" :key="i"
        >{{ l.label.replace('X', values[i]) }}
        <input
          v-if="l.lo !== l.hi"
          type="number"
          :min="l.lo"
          :max="l.hi"
          v-model.number="values[i]"
          @change="values[i] = Math.min(l.hi, Math.max(l.lo, values[i]))"
      /></label>
    </div>
    <DonorEditor
      v-if="hasRows"
      v-model="rows"
      :title="base.name"
      :mods="mods"
      :limit="limit"
      :side-limit="magicInput ? 1 : 3"
    />
    <DonorEditor
      v-if="hasDonor"
      v-model="donors"
      :title="msg('Donor|Донор') + ' · ' + bases.get(donorId)?.name"
      :mods="donorMods"
    />
    <p>{{ msg(guide.outcome) }}</p>
    <button class="ui-primary" :disabled="!ready" @click="trial">
      {{ msg('Simulate craft|Симулировать крафт') }}
    </button>
    <div class="setup">
      <label
        >{{ msg('Target for probability estimate|Цель для оценки шанса')
        }}<SearchChoice
          v-model="target"
          :options="targetOptions"
          :placeholder="msg('Choose result|Выбери результат')"
      /></label>
      <label v-if="!materialOnly">Min<input type="number" v-model.number="targetRoll" /></label
      ><button :disabled="!ready || !target" @click="measure">
        {{ msg('Estimate · 1,000 trials|Оценить · 1 000 попыток') }}</button
      ><output>{{ odds }}</output>
    </div>
    <div v-if="result" class="preview" aria-live="polite">
      <strong>{{ unique?.name ?? (materialOnly ? guide.recipe : base.name) }}</strong>
      <p v-if="result.error">
        {{
          result.error === 'tie'
            ? msg('Equal-tier candidates|Кандидаты равного тира')
            : msg('No eligible modifier|Нет подходящего мода')
        }}
        {{ result.candidates?.join(' / ') }}
      </p>
      <div v-for="(l, i) in result.lines" :key="i">
        {{ l.rank != null ? 'T' + l.rank + ' · ' : '' }}{{ l.text }}
      </div>
      <b>{{ result.extra }}</b>
    </div>
  </section>
</template>
<style scoped>
.practice {
  padding: 16px;
  background: #1a2934;
  border: 1px solid #495d6a;
  border-radius: 8px;
}
.setup {
  display: flex;
  align-items: end;
  gap: 10px;
  flex-wrap: wrap;
  margin: 12px 0;
}
.setup label,
.unique label {
  display: grid;
  gap: 3px;
}
.setup label {
  color: #bdcbd3;
}
.unique,
.preview {
  background: #121d27;
  padding: 12px;
  margin: 12px 0;
}
.unique label {
  display: flex;
  align-items: center;
  gap: 8px;
}
.unique strong,
.preview strong {
  color: #ebc480;
}
.practice input {
  width: 70px;
}
.practice input,
.practice select,
.practice button {
  background: #243441;
  color: inherit;
  border: 1px solid #526475;
  border-radius: 5px;
  padding: 5px 8px;
}
.practice button:disabled {
  opacity: 0.5;
}
</style>

<script setup>
import { computed, ref, watch } from 'vue';
import data from './cubeItems.json';
import SearchChoice from '../SearchChoice.vue';
import DonorEditor from './DonorEditor.vue';
import { availableMods, craftStep } from './craftSession.mjs';
import { formatLine } from './cubeCraft.mjs';
import { workpiece as item, commitStep, undoStep, resetItem } from './workpiece.js';
import { locale } from '../locale';
import { translate } from './catalog.mjs';
import { coinName } from '../marketArt.js';
const props = defineProps({ guide: Object, recipes: Array });
const msg = (s) => translate(s, locale.value);
const element = ref('Cold');
const bind = ref(''),
  donors = ref([]),
  mark = ref(''),
  ml = ref(84),
  forgeNumber = ref(1);
const unique = computed(() => data.uniques.find((u) => u.id === item.value.unique));
function equip(id) {
  const u = data.uniques.find((u) => u.id === id);
  if (!u) return;
  resetItem(u.base);
  item.value.rarity = 'Unique';
  item.value.unique = u.id;
  item.value.values = u.lines.map((l) => [l.hi, l.hi2]);
}
const recipeId = ref(props.guide.id),
  selected = ref(''),
  target = ref(''),
  min = ref(null),
  rank = ref(20),
  family = ref('Ward'),
  rl = ref(160),
  odds = ref(''),
  editing = ref(!item.value.steps.length);
watch(
  () => props.guide.id,
  (id) => (recipeId.value = id),
);
const recipe = computed(() => props.recipes.find((r) => r.id === recipeId.value) || props.guide);
const base = computed(() => data.bases.find((b) => b.id === item.value.base));
const mods = computed(() => availableMods(data, item.value));
const selection = computed(() => ({
  mod: selected.value,
  target: target.value,
  family: family.value,
  rl: rl.value,
  ml: ml.value,
  forgeNumber: forgeNumber.value,
  donors: donors.value,
  mark: mark.value,
  bind: bind.value,
  uniques: data.uniques,
  bases: data.bases,
  jewels: data.jewels,
  element: element.value,
  outputMods: (base, level) => availableMods(data, { base, level }),
}));
const attempt = (rng = Math.random) =>
  craftStep(item.value, recipe.value, base.value, mods.value, selection.value, rng);
const preview = computed(() => {
  try {
    attempt(() => 0.5);
    return '';
  } catch (e) {
    return e.message;
  }
});
watch([item, recipe, selection, target, min, rank], () => (odds.value = ''), { deep: true });
function apply() {
  commitStep(attempt());
  editing.value = false;
}
function estimate() {
  let hit = 0;
  const runs = 500;
  for (let i = 0; i < runs; i++) {
    try {
      const next = attempt();
      if (
        !next.destroyed &&
        next.rows.some(
          (m) =>
            m.id === target.value &&
            m.tier <= rank.value &&
            (min.value == null || min.value === '' || m.roll >= min.value),
        )
      )
        hit++;
    } catch {}
  }
  odds.value = hit + ' / ' + runs + ' · ' + ((100 * hit) / runs).toFixed(1) + '%';
}
function changeBase(id) {
  resetItem(id);
  selected.value = '';
  target.value = '';
}
</script>
<template>
  <article class="bench">
    <h1>{{ msg('Crafting session|Цепочка крафта') }}</h1>
    <div class="fields">
      <label
        >{{ msg('Recipe|Рецепт')
        }}<SearchChoice
          v-model="recipeId"
          :options="
            recipes.map((r) => ({
              value: r.id,
              label: r.recipe,
              detail: r.category === 'forge' ? 'Forge' : 'Cube',
            }))
          " /></label
      ><button v-if="item.steps.length" @click="undoStep">
        {{ msg('Undo step|Отменить шаг') }}</button
      ><button
        @click="
          resetItem(item.base);
          editing = true;
        "
      >
        {{ msg('New item|Новый предмет') }}
      </button>
    </div>
    <p>{{ msg(recipe.outcome) }}</p>
    <div v-if="!item.steps.length" class="fields">
      <label
        >{{ msg('Base|База')
        }}<SearchChoice
          :model-value="item.base"
          :options="data.bases.map((b) => ({ value: b.id, label: b.name }))"
          @update:model-value="changeBase" /></label
      ><label
        >ilvl<input
          type="number"
          v-model.number="item.level"
          min="1"
          max="100"
          @change="
            item.level = Math.min(100, Math.max(1, item.level));
            item.rows = [];
          " /></label
      ><label
        >{{ msg('Rarity|Редкость')
        }}<select v-model="item.rarity" @change="item.rows = []">
          <option v-for="r in ['Normal', 'Magic', 'Rare', 'Unique']">{{ r }}</option>
        </select></label
      ><label v-if="item.rarity === 'Unique'"
        >Unique<SearchChoice
          :model-value="item.unique"
          :options="data.uniques.map((u) => ({ value: u.id, label: u.name }))"
          @update:model-value="equip" /></label
      ><label>Base Grade<input type="number" min="1" max="100" v-model.number="item.grade" /></label
      ><label>Forge Potential<input type="number" min="0" v-model.number="item.potential" /></label
      ><label
        >{{ msg('Quality|Качество')
        }}<input type="number" min="0" v-model.number="item.quality" /></label
      ><label
        >{{ msg('Empty sockets|Пустые сокеты')
        }}<input type="number" min="0" v-model.number="item.sockets"
      /></label>
    </div>
    <DonorEditor
      v-if="!item.steps.length && ['Magic', 'Rare'].includes(item.rarity)"
      v-model="item.rows"
      :mods="mods"
      :title="base.name"
      :side-limit="item.rarity === 'Magic' ? 1 : 3"
      :limit="item.rarity === 'Magic' ? 2 : 6"
    />
    <section class="result">
      <strong>{{ base.name }} · {{ item.rarity }} · ilvl {{ item.level }}</strong>
      <div>
        Forge Potential <b>{{ item.potential }}</b> · Grade {{ item.grade }} · Quality
        {{ item.quality }}% · Sockets {{ item.sockets }}
      </div>
      <div v-if="unique" v-for="(l, i) in unique.lines">
        {{ l.label.replace('X', item.values[i][0]).replace('Y', item.values[i][1]) }}
      </div>
      <div v-for="r in item.rows" :key="r.id">
        T{{ r.tier }} · {{ formatLine(r) }} {{ r.crafted ? ' · Crafted' : '' }}
        {{ r.vow ? ' · Vow ' + r.vow + (r.vow === 2 ? ' · 85%' : '') : '' }}
      </div>
      <div v-if="item.products">{{ item.products.join(' · ') }}</div>
      <div v-if="item.runeHold">Dwarven Rune Socket</div>
      <div v-if="item.sealed || item.destroyed">{{ item.destroyed ? 'Destroyed' : 'Unsworn' }}</div>
    </section>
    <div class="fields">
      <label v-if="item.rows.length"
        >{{ msg('Modifier to change|Изменяемый мод')
        }}<SearchChoice
          v-model="selected"
          :options="item.rows.map((m) => ({ value: m.id, label: formatLine(m) }))" /></label
      ><label v-if="recipe.recipe.startsWith('Family')"
        >{{ msg('Jewel family|Семейство самоцвета')
        }}<select v-model="family">
          <option v-for="f in new Set(data.jewels.map((j) => j.family))">{{ f }}</option>
        </select></label
      ><label v-if="recipe.id === 'forge_gloom_anneal'"
        >RL<input type="number" v-model.number="rl"
      /></label>
    </div>
    <div class="fields">
      <label v-if="recipe.recipe === 'Resist Turning'"
        >Lowest resist<select v-model="element">
          <option v-for="e in ['Fire', 'Cold', 'Lightning', 'Poison']">{{ e }}</option>
        </select></label
      ><label v-if="recipe.kind === 'Bind'"
        >Unique<SearchChoice
          v-model="bind"
          :options="
            data.uniques
              .filter((u) => u.base === item.base)
              .map((u) => ({ value: u.id, label: u.name }))
          " /></label
      ><label v-if="recipe.id === 'forge_redforge'"
        >Red Forge №<input type="number" min="1" v-model.number="forgeNumber" /></label
      ><label
        v-if="
          ['Red Retempering', 'Retempering'].includes(recipe.recipe) ||
          recipe.recipe.startsWith('Runesmith')
        "
        >Monster level<input type="number" v-model.number="ml" /></label
      ><label v-if="recipe.recipe === 'Vowbinding: the Mark'"
        >Core Touched<SearchChoice
          v-model="mark"
          :options="
            data.bases
              .filter(
                (b) =>
                  b.kind === base.kind && b.slot === base.slot && b.tags.includes('CoreTouched'),
              )
              .map((b) => ({ value: b.id, label: b.name }))
          "
      /></label>
    </div>
    <DonorEditor
      v-if="['Idol Binding', 'Vowbinding: a Vow'].includes(recipe.recipe)"
      v-model="donors"
      :mods="mods"
      :title="msg('Rare donor|Редкий донор')"
    />
    <p v-if="recipe.recipe.startsWith('Regrading') || recipe.recipe === 'Red Unmaking'">
      {{
        msg(
          'Game drop weights unknown; examples use uniform draws.|Веса дропа неизвестны. Пример использует равновероятный бросок.',
        )
      }}
    </p>
    <p>
      {{ recipe.ingredients }}
      <template v-if="recipe.potential">
        · Forge Potential {{ recipe.potential.join('–') }}</template
      >
    </p>
    <button class="ui-primary" :disabled="!!preview" @click="apply">
      {{ msg('Apply to item|Применить к предмету') }}</button><small aria-live="polite">{{
      preview
    }}</small>
    <details>
      <summary>{{ msg('Target odds for the next step|Шанс цели на следующем шаге') }}</summary>
      <div class="fields">
        <SearchChoice
          v-model="target"
          :options="mods.map((m) => ({ value: m.id, label: m.label }))"
          placeholder="Modifier"
        /><label>Tier ≤<input type="number" v-model.number="rank" min="0" /></label
        ><label>Roll ≥<input type="number" v-model.number="min" /></label
        ><button :disabled="!!preview || !target" @click="estimate">500 ×</button
        ><output>{{ odds }}</output>
      </div>
    </details>
    <template v-if="item.steps.length"
      ><h3>{{ msg('Total materials spent|Расход материалов') }}</h3>
      <span v-for="(n, c) in item.spent" :key="c">{{ n }} × {{ coinName(c) }}　</span>
      <ol>
        <li v-for="(s, i) in item.steps" :key="i">{{ s.name }} · −{{ s.potential }} FP</li>
      </ol></template
    >
  </article>
</template>
<style scoped>
.bench {
  padding: 18px;
  background: #1a2934;
  border: 1px solid #495d6a;
  border-radius: 8px;
}
.fields {
  display: flex;
  align-items: end;
  gap: 8px;
  flex-wrap: wrap;
  margin: 10px 0;
}
.fields label {
  display: grid;
}
.fields input {
  width: 72px;
}
.bench button,
.bench input,
.bench select {
  background: #263846;
  color: inherit;
  padding: 5px;
  border: 1px solid #526475;
  border-radius: 4px;
}
.bench button:disabled {
  opacity: 0.5;
}
.result {
  padding: 12px;
  background: #141e28;
  color: #ead6aa;
}
.bench small {
  margin-left: 8px;
}
.bench details {
  margin: 12px 0;
}
</style>

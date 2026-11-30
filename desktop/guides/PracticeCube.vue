<script setup>
import { computed, ref } from 'vue';
import { locale } from '../locale';
import { translate } from './catalog.mjs';
import { labels, practices, evaluatePractice, practiceOutput } from './practice.mjs';
import DonorEditor from './DonorEditor.vue';
const props = defineProps({ guide: Object });
const msg = (s) => translate(s, locale.value);
const slots = practices[props.guide.recipe].flatMap((g) =>
  Array.from({ length: g.count }, () => g),
);
const items = ref(slots.map(() => '')),
  active = ref(0),
  applied = ref(false),
  rows = ref([]),
  history = ref([]);
const count = computed(() => items.value.filter(Boolean).length);
const vow = props.guide.recipe === 'Vowbinding: a Vow';
const candidates = computed(() => {
  const eligible = rows.value.filter((r) => r.eligible);
  return eligible.filter((r) => r.tier === Math.min(...eligible.map((m) => m.tier)));
});
const state = computed(() =>
  evaluatePractice(
    props.guide.recipe,
    items.value
      .map((x) => x || null)
      .filter((_, i) => i < (items.value.indexOf('') < 0 ? slots.length : items.value.indexOf(''))),
  ),
);
const product = computed(() => practiceOutput(props.guide.recipe, items.value));
const ready = computed(() => state.value === 'ready' && (!vow || candidates.value.length > 0));
function choose(id) {
  history.value.push([...items.value]);
  items.value[active.value] = id;
  const empty = items.value.indexOf('');
  if (empty >= 0) active.value = empty;
}
function undo() {
  if (applied.value) applied.value = false;
  else if (history.value.length) items.value = history.value.pop();
}
function reset() {
  applied.value = false;
  items.value = slots.map(() => '');
  rows.value = [];
  history.value = [];
  active.value = 0;
}
function icon(id) {
  if (['rough', 'cut', 'faceted', 'radiant'].includes(id)) return './ladder-art/gem.webp';
  if (id === 'embers') return './currency/core_ember.png';
  const art = {
    unique: 'p_u_dreadcrown',
    marked: 'i_arm_brigandine_e5_helm',
    magicIdol: 'i_idol_pebble',
    oneLine: 'i_idol_pebble',
    rareIdol: 'i_idol_pebble',
    donorIdol: 'i_idol_pebble',
    rI: 'i_rune_as_r64',
    rII: 'i_rune_nyd_r64',
    rIII: 'i_rune_madr_r64',
    rIV: 'i_rune_othala_r64',
    rV: 'i_rune_gebo_r64',
  };
  return './market-art/' + (art[id] || 'i_arm_brigandine_3_helm') + '.webp';
}
</script>
<template>
  <section class="practice">
    <header>
      <strong>{{ msg('Practice Cube|Тренировочный куб|练习魔方|연습 큐브') }}</strong><span
        >{{ count }} / {{ slots.length }}</span
      >
    </header>
    <div class="sockets">
      <button
        v-for="(s, i) in slots"
        :key="i"
        :disabled="applied"
        :aria-pressed="active === i"
        @click="active = i"
      >
        <img :src="icon(items[i] || s.choices[0])" :class="{ ghost: !items[i] }" alt="" /><span>{{
          msg(labels[items[i] || s.choices[0]])
        }}</span
        ><b>{{ items[i] ? '✓' : '+' }}</b>
      </button>
    </div>
    <div v-if="!applied" class="palette">
      <button v-for="id in slots[active].choices" :key="id" @click="choose(id)">
        <img :src="icon(id)" alt="" /> + {{ msg(labels[id]) }}
      </button>
    </div>
    <DonorEditor v-if="vow" v-model="rows" :locked="applied" />
    <div class="preview" aria-live="polite">
      <strong>{{
        applied ? msg('Result|Результат|结果|결과') : msg('Preview|Предпросмотр|预览|미리보기')
      }}</strong>
      <template v-if="vow"
        >Dreadcrown · {{ msg('First Vow|Первый Vow|首次誓约|첫 서약') }}
        <div v-if="candidates.length > 1">
          {{
            msg(
              'Equal-tier candidates. Check the chosen line in the game Cube.|Несколько модов одного тира. Проверь выбранную строку в игровом кубе.|同阶候选，请在游戏中核对。|동급 후보입니다. 게임에서 확인하세요.',
            )
          }}
        </div>
        <div v-for="r in candidates" :key="r.id">
          T{{ r.tier }} · {{ r.label.replace('X', r.roll) }}
        </div>
        <div v-if="!candidates.length">
          {{
            msg(
              'Add an eligible donor modifier.|Добавь подходящий мод донора.|添加可用供体词缀。|적합한 재료 옵션을 추가하세요.',
            )
          }}
        </div></template
      >
      <template v-else-if="ready"
        ><b v-if="product">{{ msg(labels[product]) }} · </b>{{ msg(guide.outcome) }}</template
      >
      <template v-else>{{
        state === 'incompatible'
          ? msg(
              'Use identical ingredients in matching slots.|Положи одинаковые материалы в парные ячейки.|请使用相同材料。|같은 재료를 사용하세요.',
            )
          : msg(guide.ingredients)
      }}</template>
    </div>
    <footer>
      <button :disabled="!ready || applied" @click="applied = true">
        {{ msg('Practice transmute|Пробная трансмутация|模拟转化|모의 변환') }}</button><button
        :disabled="!history.length && !applied"
        @click="undo"
      >
        {{ msg('Undo|Отменить шаг|撤销|실행 취소') }}</button
      ><button @click="reset">{{ msg('Reset|Сбросить|重置|초기화') }}</button>
    </footer>
  </section>
</template>
<style scoped>
.practice {
  margin: 16px 0;
  padding: 16px;
  background: #1a2934;
  border: 1px solid #495d6a;
  border-radius: 8px;
}
.practice header,
.practice footer,
.sockets,
.palette {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.practice header {
  justify-content: space-between;
  margin-bottom: 12px;
  color: #eddaae;
}
.practice button {
  background: #243441;
  color: inherit;
  border: 1px solid #526475;
  border-radius: 5px;
  padding: 6px 10px;
}
.practice button:disabled {
  opacity: 0.55;
}
.sockets button {
  display: grid;
  grid-template-columns: 40px 1fr auto;
  align-items: center;
  text-align: left;
  gap: 7px;
  max-width: 230px;
}
.sockets button[aria-pressed='true'] {
  border-color: #e6bc69;
}
.sockets img {
  width: 40px;
  height: 40px;
  object-fit: contain;
}
.ghost {
  opacity: 0.45;
}
.palette {
  margin: 12px 0;
}
.palette img {
  width: 22px;
  height: 22px;
  vertical-align: middle;
}
.preview {
  background: #131e27;
  padding: 12px;
  margin: 12px 0;
}
.preview strong {
  display: block;
  color: #a6d9c6;
}
.practice footer button:first-child {
  background: #a6d9c6;
  color: #122821;
}
</style>

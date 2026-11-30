<script setup>
import { computed, ref } from 'vue';
import { locale } from '../locale';
import { translate } from './catalog.mjs';
import { labels, practices, evaluatePractice, practiceOutput } from './practice.mjs';
const props = defineProps({ guide: Object });
const items = ref([]),
  applied = ref(false);
const msg = (s) => translate(s, locale.value);
const slots = computed(() => practices[props.guide.recipe]);
const capacity = computed(() => slots.value.reduce((sum, s) => sum + s.count, 0));
const palette = computed(() => [
  ...new Set([
    ...slots.value.flatMap((s) => s.choices),
    ...(slots.value.some((s) => s.choices.includes('rV')) ? ['rI'] : ['rV']),
  ]),
]);
const state = computed(() => evaluatePractice(props.guide.recipe, items.value));
const product = computed(() => practiceOutput(props.guide.recipe, items.value));
const nextChoices = computed(() => {
  let start = 0;
  for (const slot of slots.value) {
    if (items.value.length < start + slot.count) {
      return slot.same && items.value.length > start ? [items.value[start]] : slot.choices;
    }
    start += slot.count;
  }
  return [];
});
function undo() {
  if (applied.value) applied.value = false;
  else items.value.pop();
}
</script>
<template>
  <section class="practice">
    <header>
      <strong>{{ msg('Practice Cube|Тренировочный куб|练习魔方|연습 큐브') }}</strong><span
        v-if="!applied"
        >{{ items.length }} / {{ capacity }}</span
      >
    </header>
    <p>
      {{
        msg(
          'Build the example in ingredient order. Jewels in this tray share one family.|Собери пример в порядке рецепта. Все самоцветы в лотке одного семейства.|按配方顺序放入材料。托盘中的珠宝属于同一系列。|레시피 순서대로 넣으세요. 이 트레이의 주얼은 같은 계열입니다.',
        )
      }}
    </p>
    <div v-if="!applied" class="tray">
      <button
        v-for="id in palette"
        :key="id"
        :disabled="applied || items.length >= capacity"
        @click="items.push(id)"
      >
        + {{ msg(labels[id]) }}
      </button>
    </div>
    <ol v-if="!applied" class="contents">
      <li v-for="(id, i) in items" :key="i">
        <button
          :disabled="applied"
          @click="items.splice(i, 1)"
          :title="msg('Remove|Убрать|移除|제거')"
        >
          {{ msg(labels[id]) }} ×
        </button>
      </li>
    </ol>
    <div class="preview" aria-live="polite">
      <strong v-if="applied">{{ msg('Result|Результат|结果|결과') }}</strong>
      <strong v-else-if="state === 'ready'">{{ msg('Preview|Предпросмотр|预览|미리보기') }}</strong>
      <template v-if="state === 'ready'"
        ><b v-if="product">1 × {{ msg(labels[product]) }}</b> {{ msg(guide.outcome) }}</template
      >
      <template v-else-if="state === 'incompatible'">{{
        msg(
          'This combination does not match. Remove a material or undo the last step.|Сочетание не подходит. Убери материал или отмени последний шаг.|组合不匹配。移除材料或撤销上一步。|조합이 맞지 않습니다. 재료를 제거하거나 실행 취소하세요.',
        )
      }}</template>
      <template v-else
        >{{ msg('Next ingredient|Следующий ингредиент|下一种材料|다음 재료') }} ·
        {{ nextChoices.map((id) => msg(labels[id])).join(' / ') }}</template
      >
    </div>
    <footer>
      <button :disabled="state !== 'ready' || applied" @click="applied = true">
        {{ msg('Practice transmute|Пробная трансмутация|模拟转化|모의 변환') }}
      </button>
      <button :disabled="!items.length" @click="undo">
        {{ msg('Undo|Отменить шаг|撤销|실행 취소') }}
      </button>
      <button
        :disabled="!items.length"
        @click="
          items = [];
          applied = false;
        "
      >
        {{ msg('Reset|Сбросить|重置|초기화') }}
      </button>
    </footer>
  </section>
</template>
<style scoped>
.practice {
  margin: 20px 0;
  padding: 16px;
  border: 1px solid #425461;
  border-radius: 8px;
  background: #1b2833;
  color: #e0e8eb;
}
.practice header,
.practice footer,
.tray,
.contents {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.practice header {
  justify-content: space-between;
}
.practice header strong {
  color: #efdbac;
}
.practice p,
.practice header span {
  font-size: 12px;
  color: #b5c4ce;
}
.practice button {
  border: 1px solid #485c6b;
  border-radius: 4px;
  padding: 5px 9px;
  background: #253545;
  color: inherit;
}
.practice button:disabled {
  opacity: 0.45;
}
.practice .contents {
  list-style: none;
  padding: 0;
}
.contents li {
  margin: 0;
  padding: 0;
}
.contents button {
  border-color: #709184;
}
.preview {
  margin: 12px 0;
  padding: 10px;
  background: #141f29;
  border-radius: 4px;
}
.preview strong {
  display: block;
  color: #a8d8c4;
}
.practice footer button:first-child {
  background: #a9d8c3;
  color: #162822;
}
</style>

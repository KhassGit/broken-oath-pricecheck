<script setup>
import IdolSimulator from './IdolSimulator.vue';
import PracticeCube from './PracticeCube.vue';
import { locale } from '../locale';
import { translate } from './catalog.mjs';
defineProps({ guide: { type: Object, default: undefined }, referenceOnly: Boolean });
const msg = (text) => translate(text, locale.value);
</script>
<template>
  <article class="guide-page">
    <header v-if="!referenceOnly">
      <img :src="'./market-art/' + guide.icon + '.webp'" alt="" />
      <div>
        <small>{{ guide.recipe }}</small>
        <h1>{{ msg(guide.title) }}</h1>
      </div>
    </header>
    <IdolSimulator v-if="!referenceOnly && guide.recipe === 'Restring'" />
    <ol>
      <li>{{ msg(guide.ingredients) }}</li>
      <li>
        {{
          msg(
            'Check the recipe name in the preview|Проверь название рецепта в предпросмотре|核对预览中的配方名称|미리보기에서 레시피 이름을 확인하세요',
          )
        }}
        <strong>{{ guide.recipe }}</strong>. {{ msg(guide.outcome) }}
      </li>
      <li>
        {{
          msg(
            'If the preview matches, press Transmute.|Если предпросмотр совпал, нажми Transmute.|确认预览后点击 Transmute。|미리보기가 맞으면 Transmute를 누르세요.',
          )
        }}
      </li>
    </ol>
    <PracticeCube v-if="!referenceOnly" :key="guide.recipe" :guide="guide" />
    <figure v-if="guide.image">
      <img :src="guide.image" alt="Family Infusing" />
      <figcaption>
        {{
          msg(
            'Example of an incompatible jewel family in the Cube preview.|Пример несовместимого семейства самоцветов в предпросмотре куба.|魔方预览中的珠宝系列不兼容示例。|큐브 미리보기의 호환되지 않는 주얼 계열 예시.',
          )
        }}
      </figcaption>
    </figure>
  </article>
</template>
<style scoped>
.guide-page {
  padding: clamp(16px, 3vw, 36px);
  line-height: 1.55;
}
.guide-page header {
  display: flex;
  align-items: center;
  gap: 14px;
}
.guide-page header img {
  width: 48px;
  height: 48px;
  object-fit: contain;
}
.guide-page small,
.guide-page figcaption {
  color: #a5b9c5;
}
.guide-page h1 {
  font-size: 24px;
  color: #efdbac;
}
.guide-page ol {
  list-style: decimal;
  padding-left: 24px;
  max-width: 72ch;
}
.guide-page li {
  margin: 16px 0;
  padding-left: 6px;
}
.guide-page li::marker {
  color: #a7dbc7;
}
.guide-page figure {
  max-width: 880px;
  margin: 22px 0;
}
.guide-page figure img {
  width: 100%;
  border-radius: 6px;
}
</style>

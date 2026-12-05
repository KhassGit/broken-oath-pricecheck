<script setup>
import { locale } from '../locale';
import { translate } from './catalog.mjs';
import { patchTermSegments } from './patchTermLinks.mjs';

const props = defineProps({
  entry: { type: Object, required: true },
  catalog: { type: Array, required: true },
});
defineEmits(['read']);
const msg = (line) => translate(line, locale.value);
const segments = (line) => patchTermSegments(msg(line), props.catalog);
</script>

<template>
  <div class="patch-note-body">
    <p>{{ msg(entry.summary) }}</p>
    <section v-for="[heading, lines] in entry.sections" :key="heading">
      <h2>{{ msg(heading) }}</h2>
      <ul>
        <li v-for="(line, row) in lines" :key="line">
          <template v-for="(segment, index) in segments(line)" :key="index">
            <button
              v-if="segment.entry"
              class="patch-term"
              :data-article-link="[heading, row, index].join(':')"
              @click="$emit('read', segment.entry)"
            >
              {{ segment.text }}</button><template v-else>{{ segment.text }}</template>
          </template>
        </li>
      </ul>
    </section>
    <footer>
      {{
        msg(
          'Source: Broken Oath in-game Guide. Summary, not an exhaustive change list.|Источник: руководство внутри Broken Oath. Краткая сводка, не полный список изменений.|来源：Broken Oath 游戏内指南。此处为摘要，并非完整改动列表。|출처: Broken Oath 게임 내 가이드. 전체 목록이 아닌 요약입니다.',
        )
      }}
    </footer>
  </div>
</template>

<style scoped>
.patch-note-body section + section,
.patch-note-body footer {
  margin-top: 16px;
}
.patch-note-body h2 {
  font-size: 15px;
  margin: 0 0 8px;
}
.patch-note-body ul {
  margin: 0;
  padding-inline-start: 20px;
  list-style: disc;
}
.patch-term {
  display: inline;
  color: #a6ddcc;
  font: inherit;
  background: transparent;
  border: 0;
  padding: 0;
  text-decoration: underline;
  text-underline-offset: 3px;
  cursor: pointer;
}
.patch-note-body li + li {
  margin-top: 6px;
}
.patch-note-body footer {
  color: #a4bbc8;
  font-size: 12px;
}
</style>

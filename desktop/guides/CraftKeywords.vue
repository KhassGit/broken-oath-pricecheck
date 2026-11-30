<script setup>
import { computed } from 'vue';
import { database } from './craftingDatabase.js';
const props = defineProps({ text: String, current: Object });
defineEmits(['read']);
const segments = computed(() => {
  const map = new Map();
  for (const g of database) {
    if (g === props.current) continue;
    const word = g.recipe.toLowerCase();
    if (word.length < 4 || ['remove', 'socket', 'forge', 'scar', 'temper up', 'add'].includes(word))
      continue;
    if (!map.has(word)) map.set(word, g);
  }
  const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(
    '(?<![a-z0-9])(' +
      [...map.keys()]
        .sort((a, b) => b.length - a.length)
        .map(escape)
        .join('|') +
      ')(?![a-z0-9])',
    'gi',
  );
  return (props.text || '')
    .split(re)
    .map((text, i) => ({ text, to: i % 2 ? map.get(text.toLowerCase()) : null }));
});
</script>
<template>
  <template v-for="(s, i) in segments" :key="i"
    ><button class="keyword" v-if="s.to" @click="$emit('read', s.to)">{{ s.text }}</button
    ><template v-else>{{ s.text }}</template></template
  >
</template>
<style scoped>
button.keyword {
  display: inline;
  padding: 0;
  margin: 0;
  border: 0;
  border-radius: 0;
  background: transparent;
  color: #a6ddcc;
  font: inherit;
  text-decoration: underline;
  text-underline-offset: 2px;
  cursor: pointer;
}
</style>

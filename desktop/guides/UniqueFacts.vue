<script setup>
import catalogue from './cubeItems.json';
import { computed } from 'vue';
import { locale } from '../locale';
const props = defineProps({ uid: String });
const items = new Map(catalogue.uniques.map((item) => [item.id, item]));
const bases = new Map(catalogue.bases.map((item) => [item.id, item]));
const item = computed(() => items.get(props.uid));
function text(line) {
  const range = (lo, hi) => (lo === hi ? String(lo) : lo + '–' + hi);
  return (line.description || line.label)
    .replace(/\bX\b/g, () => (line.lo || line.hi ? range(line.lo, line.hi) : '…'))
    .replace(/\bY\b/g, () => range(line.lo2, line.hi2))
    .replace(/\{n\}\|plural\(one=([^,]+),other=([^)]*)\)/g, '$2');
}
</script>
<template>
  <section v-if="item" class="unique-facts">
    <h3>{{ locale === 'ru' ? 'Характеристики' : 'Stats' }}</h3>
    <ul>
      <li v-for="line in bases.get(item.base)?.implicit" :key="line" class="implicit">
        {{ line }}
      </li>
      <li v-for="(line, index) in item.lines" :key="index">{{ text(line) }}</li>
    </ul>
    <p v-if="item.flavour">{{ item.flavour }}</p>
  </section>
</template>
<style scoped>
.unique-facts {
  margin-block: 12px;
  min-width: 0;
}
.unique-facts h3 {
  margin: 0 0 8px;
}
.unique-facts ul {
  display: grid;
  gap: 4px;
  padding: 0;
  list-style: none;
  margin: 0;
}
.unique-facts li {
  padding: 5px 8px;
  background: #20313d;
  border-inline-start: 2px solid #92714d;
}
.unique-facts li.implicit {
  color: #abd2e7;
  border-color: #587889;
}
.unique-facts p {
  margin: 10px 0 0;
  color: #bdab90;
  font-style: italic;
}
</style>

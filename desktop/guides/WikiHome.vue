<script setup>
import { computed } from 'vue';
import { categories, groups, translate } from './catalog.mjs';
import { locale } from '../locale';
const props = defineProps(['entries', 'sections', 'art']);
defineEmits(['browse', 'tag']);
const msg = (value) => translate(value, locale.value);
function distribution(category, keys) {
  const counts = new Map();
  for (const entry of props.entries) {
    if (entry.category !== category) continue;
    for (const key of new Set(keys(entry))) counts.set(key, (counts.get(key) || 0) + 1);
  }
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 5);
}
const charts = computed(() => [
  {
    title: 'Most common gem tags|Частые теги гемов|常见宝石标签|자주 쓰이는 젬 태그',
    category: 'gems',
    tag: true,
    rows: distribution('gems', (e) => e.tags || []),
  },
  {
    title: 'Item bases by slot|Базы предметов по слотам|各部位的物品基底|슬롯별 아이템 베이스',
    category: 'bases',
    rows: distribution('bases', (e) => [e.group]),
  },
]);
</script>
<template>
  <div class="wiki-home">
    <h2>{{ msg('Explore the Wiki|Разделы вики|浏览百科|위키 둘러보기') }}</h2>
    <div class="shelves">
      <section v-for="s in sections" :key="s.title">
        <h3>{{ msg(s.title) }}</h3>
        <div class="links">
          <button v-for="id in s.ids" :key="id" @click="$emit('browse', id)">
            <img :src="art[id]" alt="" />{{ msg(categories[id]) }} ›
          </button>
        </div>
      </section>
    </div>
    <div class="charts">
      <section v-for="c in charts" :key="c.category">
        <h3>{{ msg(c.title) }}</h3>
        <button
          v-for="[key, count] in c.rows"
          :key="key"
          class="bar"
          @click="c.tag ? $emit('tag', key) : $emit('browse', c.category, key)"
        >
          <span>{{ c.tag ? key : msg(groups[key] || key) }}</span><strong>{{ count }}</strong
          ><i :style="{ width: (count / c.rows[0][1]) * 100 + '%' }"></i>
        </button>
      </section>
    </div>
  </div>
</template>
<style scoped>
.wiki-home {
  margin-bottom: 24px;
}
.shelves,
.charts {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 285px), 1fr));
  gap: 10px;
}
.wiki-home section {
  background: #1b2b36;
  border: 1px solid #344d59;
  border-radius: 8px;
  padding: 14px;
}
.wiki-home h3 {
  margin: 0 0 10px;
  color: #edcc92;
}
.links {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.links button,
.bar {
  color: #dce7ec;
  text-align: left;
  background: #243843;
  border-radius: 4px;
  padding: 5px 8px;
}
.links img {
  width: 18px;
  height: 18px;
  object-fit: contain;
  vertical-align: middle;
  margin-right: 5px;
}
.charts {
  margin-top: 14px;
}
.bar {
  position: relative;
  display: flex;
  justify-content: space-between;
  width: 100%;
  margin: 4px 0;
  padding-bottom: 7px;
  overflow: hidden;
}
.bar i {
  position: absolute;
  height: 2px;
  bottom: 0;
  left: 0;
  background: #83d8c2;
}
.charts section:nth-child(2) i {
  background: #e8bc76;
}
.wiki-home button:hover,
.wiki-home button:focus-visible {
  background: #325049;
}
</style>

<script setup>
import { computed, onMounted, ref } from 'vue';
import { leagueFile } from './leagueData';
import { locale, t } from './locale';
const props = defineProps({ build: Object });
const nodes = ref([]),
  failed = ref(false),
  query = ref(''),
  enlarged = ref(false);
async function load() {
  failed.value = false;
  try {
    nodes.value = (
      await leagueFile('https://api.playbrokenoath.com/v1/game-data/passive_tree.json', 3600000)
    ).nodes;
  } catch {
    failed.value = true;
  }
}
onMounted(load);
const active = computed(() => new Set(props.build.passive_nodes || []));
const byId = computed(() => new Map(nodes.value.map((n) => [n.Id, n])));
const path = computed(() => {
  const lines = [[], []];
  for (const n of nodes.value)
    for (const id of n.Links || []) {
      const to = byId.value.get(id);
      if (to && n.Id < id)
        lines[Number(active.value.has(n.Id) && active.value.has(id))].push(
          'M' + n.X + ' ' + n.Y + 'L' + to.X + ' ' + to.Y,
        );
    }
  return lines.map((a) => a.join(' '));
});
const bounds = computed(() => {
  if (!nodes.value.length) return '0 0 1 1';
  const x = nodes.value.map((n) => n.X),
    y = nodes.value.map((n) => n.Y),
    l = Math.min(...x) - 100,
    u = Math.min(...y) - 100;
  return [l, u, Math.max(...x) - l + 100, Math.max(...y) - u + 100].join(' ');
});
const picked = computed(() =>
  [...active.value].map((id) => byId.value.get(id) || { Id: id, Name: id.replaceAll('_', ' ') }),
);
const matches = (n) =>
  (n.Name + ' ' + n.Id).toLowerCase().includes(query.value.trim().toLowerCase());
</script>
<template>
  <section class="tree">
    <h2>
      {{ t('Пассивы') }} <small>{{ active.size }}</small>
    </h2>
    <div class="layout" :class="{ enlarged }">
      <div v-if="nodes.length" class="map">
        <svg :viewBox="bounds" role="img" :aria-label="t('Пассивы')">
          <path
            v-for="(d, i) in path"
            :d="d"
            fill="none"
            :stroke="i ? '#86dcc2' : '#42515c'"
            :stroke-width="i ? 22 : 9"
          />
          <circle
            v-for="n in nodes"
            :key="n.Id"
            :cx="n.X"
            :cy="n.Y"
            :r="active.has(n.Id) ? 30 : 15"
            :fill="active.has(n.Id) ? '#f2c573' : '#566573'"
          >
            <title>{{ n.Name }}</title>
          </circle></svg
        ><button @click="enlarged = !enlarged" :aria-expanded="enlarged">
          {{ enlarged ? '−' : '+' }} {{ locale === 'ru' ? 'Масштаб' : 'Map size' }}
        </button>
      </div>
      <div>
        <button v-if="failed" @click="load">{{ t('Повторить') }}</button>
        <h3 v-if="build.ascendancy?.nodes?.length">
          {{ locale === 'ru' ? 'Восхождение' : 'Ascendancy' }}
        </h3>
        <div class="chips">
          <span v-for="id in build.ascendancy?.nodes" :key="id">{{
            byId.get(id)?.Name || id.replaceAll('_', ' ')
          }}</span>
        </div>
        <h3>{{ locale === 'ru' ? 'Ключевые узлы' : 'Keystones & notables' }}</h3>
        <div class="chips">
          <span
            v-for="n in picked.filter((n) => ['Keystone', 'Notable'].includes(n.Kind))"
            :key="n.Id"
            :title="n.Text"
            >{{ n.Name }}</span
          >
        </div>
        <details>
          <summary>
            {{ locale === 'ru' ? 'Все выбранные узлы' : 'All allocated nodes' }} · {{ active.size }}
          </summary>
          <input
            type="search"
            v-model="query"
            :placeholder="locale === 'ru' ? 'Найти узел' : 'Find a node'"
          />
          <ul>
            <li v-for="n in picked.filter(matches)" :key="n.Id">{{ n.Name }}</li>
          </ul>
        </details>
      </div>
    </div>
  </section>
</template>
<style scoped>
.layout {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 290px), 1fr));
  gap: 16px;
}
.layout.enlarged {
  grid-template-columns: 1fr;
}
.map {
  background: #101b23;
  border: 1px solid #374a57;
  border-radius: 8px;
  position: relative;
  align-self: start;
}
.map svg {
  width: 100%;
  display: block;
}
.map button {
  position: absolute;
  bottom: 6px;
  right: 6px;
}
.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
.chips span {
  padding: 3px 7px;
  background: #233540;
  border-radius: 4px;
}
.tree h3 {
  font-size: 14px;
  color: #dfc59a;
}
.tree ul {
  max-height: 230px;
  overflow: auto;
  columns: 2;
}
.tree input {
  margin-top: 8px;
}
</style>

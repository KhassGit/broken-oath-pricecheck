<script setup>
import { computed, ref } from 'vue';
import { locale } from './locale';
import { pickCounts } from './pickRates.mjs';
const props = defineProps(['profiles', 'rules', 'labelFor']);
const emit = defineEmits(['change']);
const ru = computed(() => locale.value === 'ru');
const search = ref('');
const kinds = ['skill', 'support', 'item'];
const titles = computed(() =>
  ru.value
    ? ['Умения', 'Связанные саппорты', 'Экипировка']
    : ['Skills', 'Linked supports', 'Equipment'],
);
const lists = computed(() =>
  Object.fromEntries(kinds.map((kind) => [kind, pickCounts(props.profiles, kind, props.rules)])),
);
const rate = (n) =>
  new Intl.NumberFormat(locale.value, { style: 'percent', maximumFractionDigits: 1 }).format(
    n / props.profiles.length,
  );
function toggle(kind, id, exclude) {
  const prev = props.rules.find((r) => r.kind === kind && r.id === id);
  const next = props.rules.filter((r) => r !== prev);
  if (prev?.exclude !== exclude) next.push({ kind, id, exclude });
  emit('change', next);
}
</script>
<template>
  <section class="pick-panel">
    <header>
      <h2>{{ ru ? 'Сочетания в билдах' : 'Build combinations' }}</h2>
      <span>{{ profiles.length }} {{ ru ? 'профилей с экипировкой' : 'indexed builds' }}</span
      ><input
        type="search"
        v-model="search"
        :placeholder="ru ? 'Найти в списках' : 'Find in lists'"
        :aria-label="ru ? 'Поиск по сочетаниям' : 'Search combinations'"
      />
    </header>
    <div v-if="rules.length" class="picks">
      <button v-for="r in rules" :key="r.kind + r.id" @click="toggle(r.kind, r.id, r.exclude)">
        {{ r.exclude ? '−' : '+' }} {{ labelFor(r.kind, r.id) }} ×
      </button>
    </div>
    <div class="facets">
      <section v-for="(kind, i) in kinds" :key="kind">
        <h3>{{ titles[i] }}</h3>
        <div class="scroll">
          <div
            class="pick"
            v-for="[id, n] in lists[kind].filter(([id]) =>
              labelFor(kind, id).toLowerCase().includes(search.trim().toLowerCase()),
            )"
            :key="id"
          >
            <button
              :style="{ '--fill': (100 * n) / profiles.length + '%' }"
              @click="toggle(kind, id, false)"
              :title="labelFor(kind, id) + ' · ' + n + ' / ' + profiles.length"
              :aria-pressed="rules.some((r) => r.kind === kind && r.id === id && !r.exclude)"
            >
              <span>{{ labelFor(kind, id) }}</span><b>{{ rate(n) }}</b></button
            ><button
              @click="toggle(kind, id, true)"
              :aria-label="(ru ? 'Исключить ' : 'Exclude ') + labelFor(kind, id)"
              :title="ru ? 'Исключить' : 'Exclude'"
            >
              ⊘
            </button>
          </div>
        </div>
      </section>
    </div>
  </section>
</template>
<style scoped>
.pick-panel {
  padding: 14px;
  border: 1px solid #354b59;
  border-radius: 8px;
  background: #1a2934;
  margin: 12px 0;
}
.pick-panel header,
.picks {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.pick-panel header span {
  color: #a7bac5;
}
.pick-panel header input {
  margin-left: auto;
}
.facets {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 205px), 1fr));
  gap: 14px;
}
.scroll {
  max-height: 198px;
  overflow: auto;
}
.pick {
  display: flex;
  gap: 2px;
  margin-bottom: 3px;
}
.pick button:first-child {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 5px;
  background: linear-gradient(to right, #294440 var(--fill), #202f39 var(--fill));
  text-align: left;
}
.pick span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.pick b {
  color: #a5e0d0;
}
.pick button[aria-pressed='true'] {
  outline: 1px solid #89d3c0;
  outline-offset: -1px;
}
.picks {
  margin-top: 8px;
}
.pick-panel h2 {
  margin: 0;
}
.pick-panel h3 {
  margin: 12px 0 5px;
}
</style>

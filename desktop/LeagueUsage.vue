<script setup>
import { localTime } from './localTime.mjs';
import { computed, watch, ref } from 'vue';
import { leagueIndex, leagueMeta, selectedLeague } from './leagueData';
import { locale } from './locale';
import EntryArt from './guides/EntryArt.vue';
import { gameEntries } from './guides/gameIndex';
const props = defineProps({
  skill: { type: String, default: undefined },
  support: { type: String, default: undefined },
  unique: { type: String, default: undefined },
});
defineEmits(['builds', 'read']);
const meta = ref(null),
  index = ref(null),
  failure = ref(false);
const ru = computed(() => locale.value === 'ru');
const gems = new Map(
  gameEntries.filter((x) => x.category === 'gems').map((x) => [x.group + '/' + x.id, x]),
);
const loading = ref(false);
const retry = ref(0);
watch(
  [() => Boolean(props.unique), retry],
  async ([forUnique], _, onCleanup) => {
    let current = true;
    onCleanup(() => {
      current = false;
    });
    failure.value = false;
    loading.value = true;
    try {
      const data = await (forUnique ? leagueIndex() : leagueMeta());
      if (current) (forUnique ? index : meta).value = data;
    } catch {
      if (current) failure.value = true;
    } finally {
      if (current) loading.value = false;
    }
  },
  { immediate: true },
);
const pairs = computed(() =>
  (meta.value?.supports || [])
    .filter((r) => (props.skill ? r.skill === props.skill : r.support === props.support))
    .filter((r) => r.skill !== 'hidden' && r.support !== 'hidden')
    .sort((a, b) => b.heroes - a.heroes),
);
const skillUsers = computed(() => meta.value?.skills?.find((s) => s.id === props.skill)?.heroes);
const share = (n) =>
  new Intl.NumberFormat(locale.value, { style: 'percent', maximumFractionDigits: 1 }).format(
    n / skillUsers.value,
  );
const wearers = computed(
  () => index.value?.heroes?.filter((h) => h.worn?.includes(props.unique)) || [],
);
const top = computed(() => {
  const counts = new Map();
  for (const h of wearers.value)
    if (h.main_skill && h.main_skill !== 'hidden')
      counts.set(h.main_skill, (counts.get(h.main_skill) || 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1]).slice(0, 5);
});
const other = (r) =>
  props.skill ? gems.get('support/' + r.support) : gems.get('active/' + r.skill);
</script>
<template>
  <section class="usage">
    <h3>
      {{
        unique
          ? ru
            ? 'В опубликованных билдах'
            : 'Published builds'
          : ru
            ? 'Связки в ладдере'
            : 'Ladder gem links'
      }}
    </h3>
    <template v-if="unique && index">
      <p>
        {{ wearers.length }} / {{ index.covered }} · {{ selectedLeague.name }} ·
        {{ localTime(index.time, locale) }}
      </p>
      <button v-for="[id, n] in top" :key="id" @click="$emit('builds', { skill: id, unique })">
        <EntryArt v-if="gems.has('active/' + id)" :entry="gems.get('active/' + id)" />{{
          gems.get('active/' + id)?.name || id
        }}
        · {{ n }} →
      </button>
    </template>
    <template v-else-if="!unique && meta">
      <small
        >{{ selectedLeague.name }} · {{ meta.window_days }} {{ ru ? 'дн.' : 'days' }} ·
        {{ localTime(meta.generated_at, locale) }}</small
      >
      <p v-if="!pairs.length">
        {{ ru ? 'В этом снимке связок нет.' : 'No links in this snapshot.' }}
      </p>
      <div v-for="r in pairs" :key="r.skill + r.support" class="pair">
        <button @click="other(r) && $emit('read', other(r))" :disabled="!other(r)">
          <EntryArt v-if="other(r)" :entry="other(r)" />{{
            other(r)?.name || (skill ? r.support : r.skill)
          }}</button
        ><button @click="$emit('builds', { skill: r.skill, support: r.support })">
          <b v-if="skillUsers && r.heroes <= skillUsers" :title="r.heroes + ' / ' + skillUsers">{{
            share(r.heroes)
          }}</b>
          {{ r.heroes }} · {{ ru ? 'Билды' : 'Builds' }} →
        </button>
      </div>
    </template>
    <button v-if="failure" @click="retry++">
      {{ ru ? 'Повторить загрузку' : 'Retry loading' }}</button><small v-else-if="loading">{{
      ru ? 'Загрузка…' : 'Loading…'
    }}</small>
    <small v-else-if="unique ? !index : !meta">{{
      ru ? 'Для этой лиги нет снимка билдов.' : 'No build snapshot is available for this league.'
    }}</small>
  </section>
</template>
<style scoped>
.usage {
  margin: 12px 0;
}
.usage h3 {
  margin: 0 0 6px;
}
.usage button {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 8px;
  color: #a8e1d1;
  background: #21323e;
  border-radius: 4px;
}
.usage .entry-art {
  height: 20px;
  width: 20px;
}
.pair {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  margin-top: 4px;
}
.usage small {
  color: #aec2cf;
}
</style>

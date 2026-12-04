<script setup>
import { computed, ref, watch } from 'vue';
import { locale } from '../locale';
import { translate } from './catalog.mjs';
import { nextPool } from './idolProgression.mjs';
import { simulateRoute } from './idolRoute.mjs';
const props = defineProps({
  pools: { type: Object, default: undefined },
  level: { type: Number, default: undefined },
  first: { type: Object, default: undefined },
  rank: { type: Number, default: undefined },
  families: { type: Array, default: undefined },
});
const msg = (s) => translate(s, locale.value);
const chosen = ref(''),
  secondId = ref(''),
  lastId = ref(''),
  stats = ref(null);
const initial = computed(() => (props.first ? [{ id: props.first.id }] : []));
const families = computed(() =>
  props.families.filter(
    (f) => initial.value.length && nextPool(props.pools, initial.value, f).length,
  ),
);
const family = computed(() =>
  families.value.includes(chosen.value) ? chosen.value : families.value[0],
);
const pool = computed(() =>
  family.value ? nextPool(props.pools, initial.value, family.value) : [],
);
const second = computed(() => pool.value.find((m) => m.id === secondId.value) || pool.value[0]);
const lastPool = computed(() =>
  second.value ? nextPool(props.pools, [...initial.value, second.value]) : [],
);
const last = computed(() =>
  lastPool.value.some((m) => m.id === lastId.value) ? lastId.value : '',
);
watch(
  [() => props.pools, () => props.first, () => props.rank, family, second, last],
  () => (stats.value = null),
);
function run() {
  stats.value = simulateRoute(
    props.pools,
    props.level,
    props.first.id,
    props.rank,
    family.value,
    second.value.id,
    last.value,
  );
}
const pct = (n, d) =>
  new Intl.NumberFormat(locale.value, { style: 'percent', maximumFractionDigits: 2 }).format(n / d);
</script>
<template>
  <details class="route">
    <summary>{{ msg('Whole-chain odds|Шанс всей цепочки|完整路线概率|전체 경로 확률') }}</summary>
    <p>
      {{
        msg(
          'One attempt starts with one Restring. It must roll just the selected modifier at the selected tier or better.|Одна попытка начинается с одного Restring. Должен выпасть только выбранный мод нужного тира или лучше.|每次从一次 Restring 开始，须只获得目标词缀且满足目标阶级。|시도마다 Restring 한 번으로 시작하며 원하는 등급 이상의 목표 옵션 한 줄이 필요합니다.',
        )
      }}
    </p>
    <label
      >Family Infusing
      <select :value="family" @change="chosen = $event.target.value">
        <option v-for="f in families" :key="f">{{ f }}</option>
      </select>
      <select :value="second?.id" @change="secondId = $event.target.value">
        <option v-for="m in pool" :key="m.id" :value="m.id">{{ m.name }}</option>
      </select></label
    >
    <label
      >Awakening
      <select :value="last" @change="lastId = $event.target.value">
        <option value="">
          {{ msg('Keep both mods|Сохранить оба мода|保留两条词缀|두 옵션 유지') }}
        </option>
        <option v-for="m in lastPool" :key="m.id" :value="m.id">+ {{ m.name }}</option>
      </select></label
    >
    <button class="ui-primary" :disabled="!second" @click="run">
      {{
        msg('Simulate 10,000 chains|Смоделировать 10 000 цепочек|模拟 10000 次|경로 10000회 모의')
      }}
    </button>
    <div v-if="stats" aria-live="polite">
      <b>≈ {{ pct(stats.final, stats.trials) }}</b> · {{ stats.final }} / {{ stats.trials }}
      <p>
        Restring {{ stats.first }} → Family Infusing {{ stats.second }} → Awakening
        {{ stats.final }}
      </p>
    </div>
    <details>
      <summary>
        {{
          msg(
            'Jewel families on this base|Семейства на этой базе|此基底的珠宝系列|이 베이스의 보석 계열',
          )
        }}
      </summary>
      <div v-for="f in props.families" :key="f">
        <strong>{{ f }}</strong> ·
        {{
          [...pools.Prefix, ...pools.Suffix]
            .filter((m) => m.families.includes(f))
            .map((m) => m.name)
            .join(' · ') || '—'
        }}
      </div>
    </details>
  </details>
</template>
<style scoped>
.route {
  border-top: 1px solid #465866;
  padding-top: 12px;
}
.route label {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  margin: 8px 0;
}
.route select,
.route button {
  background: #253746;
  color: #e2eaed;
  border: 1px solid #536777;
  border-radius: 4px;
  padding: 6px;
}
.route b {
  color: #b1e6cb;
}
</style>

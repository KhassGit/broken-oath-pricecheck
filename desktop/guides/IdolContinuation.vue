<script setup>
import { computed, ref } from 'vue';
import { locale } from '../locale';
import { translate } from './catalog.mjs';
import { awaken, infuseIdol } from './idolRoute.mjs';
import { nextPool, nextOdds } from './idolProgression.mjs';
const props = defineProps({
  pools: { type: Object, default: undefined },
  lines: { type: Array, default: undefined },
  families: { type: Array, default: undefined },
  rare: Boolean,
  level: { type: Number, default: undefined },
});
const emit = defineEmits(['advance', 'undo']);
const msg = (s) => translate(s, locale.value);
const failed = ref(false);
const op = ref('infuse'),
  selected = ref('');
const infuse = computed(() => props.lines.length === 1 && op.value === 'infuse');
const available = computed(() =>
  props.families.filter((f) => nextPool(props.pools, props.lines, f).length),
);
const family = computed(() =>
  available.value.includes(selected.value) ? selected.value : available.value[0],
);
const pool = computed(() =>
  infuse.value && !family.value
    ? []
    : nextPool(props.pools, props.lines, infuse.value ? family.value : null),
);
const odds = computed(() => nextOdds(pool.value));
const pct = (v) =>
  new Intl.NumberFormat(locale.value, { style: 'percent', maximumFractionDigits: 2 }).format(v);
function apply() {
  if (props.rare || !pool.value.length) return;
  const res = infuse.value
    ? infuseIdol(props.pools, props.lines, family.value)
    : awaken(props.pools, props.lines, props.level);
  failed.value = !res;
  if (res)
    emit('advance', {
      ...res,
      recipe: infuse.value ? 'Family Infusing' : 'Awakening',
      rare: !infuse.value,
    });
}
</script>
<template>
  <section class="nextstep" v-if="lines.length && !rare">
    <h3>
      {{ msg('Continue with this idol|Докрафтить этот идол|继续制作此神像|이 우상으로 계속 제작') }}
    </h3>
    <select v-if="lines.length === 1" v-model="op" aria-label="Recipe">
      <option value="infuse">Family Infusing</option>
      <option value="awaken">Awakening</option>
    </select>
    <strong v-else>Awakening</strong>
    <label v-if="infuse"
      >2 × Rough
      <select :value="family" @change="selected = $event.target.value">
        <option v-for="f in available" :value="f" :key="f">{{ f }}</option>
      </select>
      Jewel</label
    >
    <p v-else>
      2 × Cut+ · {{ level < 25 ? '3' : '4 (45%) / 5 (40%) / 6 (15%)' }}
      {{
        msg(
          'total lines before pool limits|строк всего до ограничений пула|词缀池限制前的总条数|풀 제한 전 총 옵션 수',
        )
      }}
    </p>
    <details v-if="infuse">
      <summary>
        {{ msg('Odds for the next line|Шансы следующего мода|下一条词缀概率|다음 옵션 확률') }}
      </summary>
      <div v-for="m in odds" :key="m.id">
        <details>
          <summary>{{ m.name }} · {{ pct(m.tiers.reduce((a, t) => a + t.chance, 0)) }}</summary>
          <small v-for="t in m.tiers" :key="t.rank"
            >T{{ t.rank }} [{{ t.min }}–{{ t.max }}] {{ pct(t.chance) }}
          </small>
        </details>
      </div>
    </details>
    <p v-if="failed" role="status">
      {{
        msg(
          'No compatible roll in 200 tries.|За 200 попыток подходящий мод не выпал.|200 次尝试未命中。|200회 시도에서 실패했습니다.',
        )
      }}
    </p>
    <button class="ui-primary" :disabled="!pool.length" @click="apply">
      {{ infuse ? 'Family Infusing → Magic' : 'Awakening → Rare' }}
    </button>
  </section>
</template>
<style scoped>
.nextstep {
  border-top: 1px solid #475765;
  margin-top: 12px;
  padding-top: 12px;
}
.nextstep h3 {
  color: #e6cc99;
  margin: 0 0 10px;
}
.nextstep label {
  display: block;
  margin: 8px 0;
}
.nextstep button,
.nextstep select {
  background: #253746;
  color: #e2eaed;
  border: 1px solid #536777;
  border-radius: 4px;
  padding: 5px;
}
.nextstep button {
  margin-top: 9px;
  background: #b1d9c6;
  color: #182624;
}
.nextstep summary {
  cursor: pointer;
}
.nextstep small {
  display: block;
  padding-left: 12px;
}
</style>

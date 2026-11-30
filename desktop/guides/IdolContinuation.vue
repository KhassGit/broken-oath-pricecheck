<script setup>
import { computed, ref } from 'vue';
import { locale } from '../locale';
import { translate } from './catalog.mjs';
import { nextPool, nextOdds, advanceIdol } from './idolProgression.mjs';
const props = defineProps({ pools: Object, lines: Array, families: Array, rare: Boolean });
const emit = defineEmits(['advance', 'undo']);
const msg = (s) => translate(s, locale.value);
const op = ref('infuse'),
  selected = ref(''),
  extra = ref(1);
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
const maxExtra = computed(() =>
  ['Prefix', 'Suffix'].reduce((sum, side) => {
    const used = props.lines.filter((line) =>
      props.pools[side].some((m) => m.id === line.id),
    ).length;
    return (
      sum +
      Math.min(
        3 - used,
        new Set(
          nextPool(props.pools, props.lines)
            .filter((m) => m.side === side)
            .map((m) => m.group),
        ).size,
      )
    );
  }, 0),
);
function apply() {
  if (props.rare || !pool.value.length) return;
  const res = advanceIdol(props.pools, props.lines, {
    family: infuse.value ? family.value : null,
    extra: Math.min(extra.value, maxExtra.value),
  });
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
    <label v-else
      >2 × Cut+ ·
      {{ msg('Extra lines to model|Новых модов в модели|模拟新增词缀数|모의 추가 옵션 수') }}
      <select v-model.number="extra">
        <option v-for="n in maxExtra" :value="n" :key="n">{{ n }}</option>
      </select></label
    >
    <p>
      {{
        msg(
          'Existing rolls are kept (100%).|Текущие моды и их значения сохраняются (100%).|保留现有词缀及数值（100%）。|기존 옵션과 수치 유지 (100%).',
        )
      }}
    </p>
    <details>
      <summary>
        {{ msg('Odds for the next line|Шансы следующего мода|下一条词缀概率|다음 옵션 확률') }}
      </summary>
      <p>
        {{
          msg(
            'Model weights are recalculated after every draw. Families are matched by jewel stats and tags. Awakening line count is a scenario setting.|После каждого броска модель пересчитывает веса. Семейства сопоставлены по статам и тегам самоцветов. Число новых модов при Awakening задаётся для сценария.|每次抽取后重新计算权重。按珠宝属性和标签匹配系列，觉醒新增条数由用户设置。|추첨마다 가중치를 다시 계산합니다. 주얼 능력치와 태그로 계열을 연결하며 각성의 추가 줄 수는 시나리오 설정입니다.',
          )
        }}
      </p>
      <div v-for="m in odds" :key="m.id">
        <details>
          <summary>{{ m.name }} · {{ pct(m.tiers.reduce((a, t) => a + t.chance, 0)) }}</summary>
          <small v-for="t in m.tiers" :key="t.rank"
            >T{{ t.rank }} [{{ t.min }}–{{ t.max }}] {{ pct(t.chance) }}
          </small>
        </details>
      </div>
    </details>
    <button :disabled="!pool.length" @click="apply">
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

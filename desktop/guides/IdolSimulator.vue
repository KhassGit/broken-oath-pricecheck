<script setup>
import CubeTray from './CubeTray.vue';
import { computed, ref, watch } from 'vue';
import { rollMagic } from './idolRoute.mjs';
import IdolRoute from './IdolRoute.vue';
import IdolContinuation from './IdolContinuation.vue';
import data from './idolRolls.json';
import { gameArtSrc } from '../gameArtSrc.mjs';
import { eligiblePool, tierChances } from './idolSimulator.mjs';
import { translate } from './catalog.mjs';
import { locale } from '../locale';
const msg = (s) => translate(s, locale.value);
const base = ref(data.bases[0]),
  ilvl = ref(84),
  side = ref('Prefix'),
  targetId = ref(''),
  rank = ref(0);
const pools = computed(() =>
  Object.fromEntries(
    ['Prefix', 'Suffix'].map((s) => [
      s,
      eligiblePool(data.mods, base.value.tag, Number(ilvl.value), s),
    ]),
  ),
);
const pool = computed(() => pools.value[side.value]);
const target = computed(() => pool.value.find((m) => m.id === targetId.value) || pool.value[0]);
const chances = computed(() =>
  tierChances([...pools.value.Prefix, ...pools.value.Suffix], target.value).map((t) => ({
    ...t,
    chance: t.chance * 0.5,
  })),
);
const chance = computed(() =>
  chances.value
    .filter((t) => !rank.value || t.rank <= rank.value)
    .reduce((sum, t) => sum + t.chance, 0),
);
const result = ref([]),
  runs = ref(0),
  hits = ref(0);
const history = ref([]);
const rare = computed(() => Boolean(history.value.at(-1)?.rare));
function advance(step) {
  history.value.push({ ...step, previous: result.value });
  result.value = step.lines;
}
function undoStep() {
  const step = history.value.pop();
  if (step) result.value = step.previous;
}
function reset() {
  history.value = [];
  runs.value = 0;
  hits.value = 0;
  result.value = [];
}
watch([base, ilvl], reset, { flush: 'sync' });
watch(
  [side, targetId, rank],
  () => {
    hits.value = 0;
    runs.value = 0;
  },
  { flush: 'sync' },
);
watch(chances, (rows) => {
  if (!rows.some((t) => t.rank === rank.value)) rank.value = 0;
});
const canRoll = computed(() => Boolean(target.value));
function simulate(n, stopOnHit = false) {
  if (!canRoll.value || history.value.length) return;
  for (let i = 0; i < n; i++) {
    const lines = rollMagic(pools.value);
    result.value = lines;
    runs.value++;
    const hit =
      lines.length === 1 &&
      lines[0].id === target.value.id &&
      (!rank.value || lines[0].rank <= rank.value);
    if (hit) hits.value++;
    if (hit && stopOnHit) break;
  }
}
const pct = (v) =>
  new Intl.NumberFormat(locale.value, { style: 'percent', maximumFractionDigits: 2 }).format(v);
const sideName = (s) =>
  s === 'Prefix' ? msg('Prefix|Префикс|前缀|접두') : msg('Suffix|Суффикс|后缀|접미');
</script>
<template>
  <section class="rollsim">
    <h2>{{ msg('Idol simulator|Симулятор идолов|神像模拟器|우상 시뮬레이터') }}</h2>
    <CubeTray
      recipe="Restring"
      :entries="[
        { name: base.name, icon: gameArtSrc('./market-art/' + base.icon + '.webp') },
        { name: msg('Any jewel|Любой самоцвет') },
      ]"
    />
    <div class="layout">
      <div class="controls">
        <fieldset class="base-picker">
          <legend>{{ msg('Base|База|基底|베이스') }}</legend>
          <button
            v-for="b in data.bases"
            :key="b.icon"
            :title="b.name"
            :aria-label="b.name"
            :aria-pressed="base.icon === b.icon"
            @click="base = b"
          >
            <img :src="gameArtSrc('./market-art/' + b.icon + '.webp')" alt="" />
          </button>
        </fieldset>
        <label
          >ilvl<input
            v-model.number="ilvl"
            type="number"
            :min="base.level"
            max="100"
            @change="ilvl = Math.max(base.level, Math.min(100, Number(ilvl) || base.level))"
        /></label>
        <label
          >{{ msg('Target affix|Тип цели|目标词缀|목표 옵션')
          }}<select v-model="side">
            <option v-for="s in ['Prefix', 'Suffix']" :key="s" :value="s">{{ sideName(s) }}</option>
          </select></label
        >
        <label
          >{{ msg('Target modifier|Нужный мод|目标属性|목표 속성')
          }}<select :value="target?.id" @change="targetId = $event.target.value">
            <option v-for="m in pool" :key="m.id" :value="m.id">{{ m.name }}</option>
          </select></label
        >
        <label
          >{{ msg('Tier or better|Тир или лучше|该阶或更高|해당 등급 이상')
          }}<select v-model="rank">
            <option :value="0">{{ msg('Any tier|Любой тир|任意阶|모든 등급') }}</option>
            <option v-for="t in chances" :key="t.rank" :value="t.rank">
              T{{ t.rank }} [{{ t.min }}–{{ t.max }}]
            </option>
          </select></label
        >
      </div>
      <div class="output">
        <p v-if="!canRoll">
          {{
            msg(
              'No eligible affix for this configuration. Raise the item level or change slots.|Для этих условий нет подходящего мода. Повысь ilvl или измени тип мода.|当前条件没有可用词缀。提高物品等级或更改词缀类型。|이 조건에 맞는 옵션이 없습니다. 레벨이나 옵션 종류를 바꾸세요.',
            )
          }}
        </p>
        <p>
          <strong>{{ pct(chance) }}</strong>
          {{ msg('for a single target line|на одинокий целевой мод|单条目标词缀|목표 옵션 한 줄') }}
        </p>
        <button class="ui-primary" :disabled="!canRoll || history.length > 0" @click="simulate(1)">
          {{ msg('Roll once|Крутить|模拟一次|한 번 굴리기') }}
        </button>
        <button :disabled="!canRoll || history.length > 0" @click="simulate(1000)">× 1 000</button>
        <button :disabled="!canRoll || history.length > 0" @click="simulate(1000, true)">
          {{
            msg(
              'Until target (max 1,000)|До цели (до 1 000)|直到命中（最多1000次）|목표까지 (최대 1,000회)',
            )
          }}
        </button>
        <button :disabled="!result.length" @click="reset">
          {{ msg('Reset|Сбросить|重置|초기화') }}
        </button>
        <p aria-live="polite">
          {{ msg('Target hits|Попадания в цель|命中目标|목표 적중') }} · {{ hits }} / {{ runs }}
        </p>
        <div class="item">
          <img :src="gameArtSrc('./market-art/' + base.icon + '.webp')" :alt="base.name" />
          <div>
            <strong>{{ base.name }}</strong><small
              >{{ rare ? 'Rare' : 'Magic' }} · ilvl {{ ilvl }}</small
            >
          </div>
          <ul v-if="result.length">
            <li
              v-for="line in result"
              :key="line.id"
              :class="{ hit: line.id === target?.id && (!rank || line.rank <= rank) }"
            >
              {{ line.text }} <b>T{{ line.rank }}</b>
            </li>
          </ul>
        </div>
      </div>
    </div>
    <IdolRoute
      :pools="pools"
      :level="Number(ilvl)"
      :first="target"
      :rank="rank"
      :families="data.families"
    />
    <IdolContinuation
      :level="Number(ilvl)"
      :pools="pools"
      :lines="result"
      :families="data.families"
      :rare="rare"
      @advance="advance"
    />
    <section v-if="history.length">
      <div v-for="(step, i) in history" :key="i">
        <strong>{{ step.recipe }}</strong>
        <div v-for="draw in step.draws" :key="draw.line.id">
          + {{ draw.line.text }} · T{{ draw.line.rank }}
          <template v-if="draw.probability">· {{ pct(draw.probability) }}</template>
        </div>
      </div>
      <button @click="undoStep">{{ msg('Undo craft|Отменить крафт|撤销制作|제작 취소') }}</button>
    </section>
    <details>
      <summary>
        {{
          msg(
            'Tier odds and assumptions|Шансы по тирам и условия расчёта|各阶概率和计算条件|등급별 확률 및 조건',
          )
        }}
      </summary>
      <p>
        {{
          msg(
            'This model rolls one ordinary affix of each selected type. It uses the game catalogue weights for eligible modifiers and tiers at this item level. It does not estimate how often Restring grants two lines or a Riven roll.|Модель бросает по одному обычному моду каждого выбранного типа. Веса модов и тиров взяты из каталога игры с учётом базы и ilvl. Частота двух модов и шанс Riven при Restring в расчёт не входят.|模型按物品等级和基底从游戏数据中加权抽取各选定类型的一个普通词缀。不计算双词缀或 Riven 出现率。|게임 데이터의 베이스와 레벨별 가중치로 선택한 종류의 일반 옵션을 하나씩 뽑습니다. 두 줄 또는 Riven 발생률은 포함하지 않습니다.',
          )
        }}
      </p>
      <div v-for="t in chances" :key="t.rank" class="tier">
        <span>T{{ t.rank }} · {{ t.min }}–{{ t.max }}</span
        ><meter :value="t.chance" :max="Math.max(...chances.map((v) => v.chance))"></meter
        >{{ pct(t.chance) }}
      </div>
    </details>
  </section>
</template>
<style scoped>
.rollsim {
  background: #182531;
  border: 1px solid #405667;
  border-radius: 8px;
  padding: 18px;
  margin: 18px 0;
  color: #e2e9ec;
}
.rollsim h2 {
  font-size: 18px;
  color: #efd8a8;
  margin: 0 0 14px;
}
.layout {
  display: grid;
  grid-template-columns: minmax(180px, 1fr) minmax(205px, 1fr);
  gap: 18px;
}
.controls {
  display: grid;
  gap: 6px;
}
.controls label {
  display: grid;
  font-size: 12px;
  color: #bfcdd4;
}
.controls select,
.controls input,
.output button {
  background: #233241;
  border: 1px solid #526674;
  border-radius: 4px;
  color: inherit;
  padding: 5px;
  min-width: 0;
}
.controls .pair {
  display: flex;
  align-items: center;
  gap: 6px;
}
.item {
  background: #192029;
  border: 1px solid #6d5c43;
  border-radius: 6px;
  padding: 12px;
  display: grid;
  grid-template-columns: 52px 1fr;
  align-items: center;
  gap: 8px;
}
.item img {
  width: 48px;
  height: 48px;
  object-fit: contain;
}
.item strong,
.item small {
  display: block;
}
.item strong {
  color: #c4b6eb;
}
.item ul {
  grid-column: 1/-1;
  list-style: none;
  margin: 0;
  padding: 0;
}
.item li {
  font-size: 13px;
  padding: 3px 0;
  border-top: 1px solid #384453;
}
.item b {
  float: right;
  color: #e6c381;
}
.hit,
.output p strong {
  color: #b1e6cb;
}
.output button {
  margin-right: 5px;
  cursor: pointer;
}
.output button:first-of-type {
  background: #a9d8c3;
  color: #14241e;
}
.rollsim details {
  margin-top: 14px;
  font-size: 13px;
}
.rollsim summary {
  cursor: pointer;
}
.tier {
  display: grid;
  grid-template-columns: 95px minmax(40px, 130px) 60px;
  align-items: center;
  gap: 8px;
}
.tier meter {
  width: 100%;
}
@media (max-width: 750px) {
  .layout {
    grid-template-columns: 1fr;
  }
}
.base-picker {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 4px;
  padding: 0;
  border: 0;
  margin: 0;
  min-width: 0;
}
.base-picker legend {
  color: #bfced7;
  font-size: 12px;
}
.base-picker button {
  background: #17212d;
  border: 1px solid #3a4d5d;
  border-radius: 5px;
  cursor: pointer;
}
.base-picker button[aria-pressed='true'] {
  background: #33403b;
  border-color: #d3b879;
}
.base-picker img {
  width: 32px;
  height: 32px;
  object-fit: contain;
}
</style>

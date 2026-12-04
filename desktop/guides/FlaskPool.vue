<script setup>
import { computed, ref } from 'vue';
import { locale } from '../locale';
import AffixBadge from '../AffixBadge.vue';
import { vessels } from './combatEntries';
const props = defineProps({ entry: { type: Object, default: undefined } });
const ru = computed(() => locale.value === 'ru');
const vessel = ref(''),
  search = ref(''),
  source = ref('roll');
const kinds = { Prefix: 'Prefixes', Suffix: 'Suffixes', Oath: 'Oath', Core: 'Core' };
const rows = computed(() =>
  props.entry.pool.filter(
    (m) =>
      (source.value === 'roll'
        ? m.Weight > 0 && !m.Recipe && !m.Later
        : source.value === 'recipe'
          ? m.Recipe
          : !m.Weight && !m.Recipe) &&
      (!vessel.value || vessels.find((v) => v.Id === vessel.value)?.[kinds[m.Kind]] > 0) &&
      (m.Name + ' ' + m.Text).toLowerCase().includes(search.value.trim().toLowerCase()),
  ),
);
const effect = (m, t) => m.Text.replaceAll('{v}', t.Value).replaceAll('{v2}', t.Value2 ?? '');
</script>
<template>
  <section class="pool">
    <h2>{{ ru ? 'Заряды и длительность' : 'Charges and duration' }}</h2>
    <dl class="charge-grid">
      <div>
        <dt>{{ ru ? 'Запас зарядов' : 'Charge capacity' }}</dt>
        <dd>{{ entry.charges.Max }}</dd>
      </div>
      <div>
        <dt>{{ ru ? 'Расход за глоток' : 'Cost per drink' }}</dt>
        <dd>{{ entry.charges.PerUse }}</dd>
      </div>
      <div>
        <dt>{{ ru ? 'Глотков при полном запасе' : 'Uses when full' }}</dt>
        <dd>{{ Math.floor(entry.charges.Max / entry.charges.PerUse) }}</dd>
      </div>
    </dl>
    <p v-if="entry.role === 'Utility'">
      {{ ru ? 'Базовый эффект действует ' : 'The base buff lasts ' }}{{ entry.charges.Duration }}
      {{
        ru
          ? 'с. Эффекты «при использовании» срабатывают сразу.'
          : 's. On-drink effects trigger immediately.'
      }}
    </p>
    <p v-else>
      {{
        ru
          ? 'По игровой подсказке 70% восстановления происходит сразу, остаток — за 1 с.'
          : 'The in-game tooltip gives 70% of the recovery immediately and the rest over 1 s.'
      }}
    </p>
    <p>
      {{ ru ? 'Зарядов за убийство' : 'Charges gained per kill' }} ·
      {{ [...new Set(entry.charges.PerKill)].join(' / ') }}
    </p>
    <h2>{{ ru ? 'Пул модификаторов' : 'Modifier pool' }}</h2>
    <label
      >{{ ru ? 'Сосуд' : 'Vessel' }}
      <select v-model="vessel">
        <option value="">{{ ru ? 'Все сосуды' : 'All vessels' }}</option>
        <option v-for="v in vessels" :key="v.Id" :value="v.Id">{{ v.Name }}</option>
      </select></label
    >
    <select v-model="source" :aria-label="ru ? 'Источник мода' : 'Modifier source'">
      <option value="roll">{{ ru ? 'В пуле ролла' : 'Rollable' }}</option>
      <option value="recipe">{{ ru ? 'Только рецепт' : 'Recipe only' }}</option>
      <option value="off">{{ ru ? 'Без веса в пуле' : 'Outside roll pool' }}</option>
    </select>
    <input
      v-model="search"
      type="search"
      :placeholder="ru ? 'Название или эффект' : 'Name or effect'"
    />
    <p v-if="vessel">
      {{
        Object.entries(kinds)
          .map(([k, field]) => k + ' ×' + vessels.find((v) => v.Id === vessel)[field])
          .join(' · ')
      }}
    </p>
    <p v-if="!rows.length">{{ ru ? 'Нет подходящих модов' : 'No matching modifiers' }}</p>
    <template v-for="kind in Object.keys(kinds)" :key="kind"
      ><section v-if="rows.some((m) => m.Kind === kind)">
        <h3>{{ kind }} · {{ rows.filter((m) => m.Kind === kind).length }}</h3>
        <details v-for="m in rows.filter((x) => x.Kind === kind)" :key="m.Id">
          <summary>
            <strong>{{ m.Name }}</strong> <AffixBadge :kind="m.Kind" /><span class="mod-effect">{{
              effect(m, m.Tiers.at(-1))
            }}</span>
          </summary>
          <p v-if="m.Weight">{{ ru ? 'Вес в пуле' : 'Roll weight' }} · {{ m.Weight }}</p>
          <p v-if="m.Material">{{ ru ? 'Материал' : 'Material' }} · {{ m.Material }}</p>
          <div v-for="tier in m.Tiers" :key="tier.Tier">
            <AffixBadge :kind="'T' + tier.Tier" /> · RL {{ tier.MinRL }} · {{ effect(m, tier) }}
          </div>
        </details>
      </section></template
    >
  </section>
</template>
<style scoped>
.charge-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.charge-grid div {
  background: #20313c;
  border-radius: 5px;
  padding: 8px 12px;
}
.charge-grid dt {
  color: #b7c8d0;
}
.charge-grid dd {
  margin: 3px 0 0;
  color: #edd29b;
  font-weight: bold;
}
.pool details {
  padding: 8px 10px;
  border: 1px solid #354955;
  background: #192832;
  border-radius: 5px;
  margin-block: 5px;
}
.pool summary {
  cursor: pointer;
}
.mod-effect {
  display: block;
  margin: 4px 0 0 1em;
  color: #c2d5dd;
}
.pool summary strong {
  color: #edd29b;
}
.pool input,
.pool select {
  padding: 6px;
  background: #17232d;
  color: inherit;
}
.pool details div {
  margin-top: 5px;
  color: #c1d2db;
}
</style>

<script setup>
import { computed, ref, useId } from 'vue';
import snapshot from './combatSnapshot.json';
import { locale } from '../locale';
import { translate } from './catalog.mjs';
const props = defineProps({ entry: { type: Object, default: undefined } });
const level = ref(1),
  rl = ref(1);
const msg = (s) => translate(s, locale.value);
const rules = snapshot.scaling;
const levelErrorId = useId();
const rows = computed(() => {
  const n = level.value,
    s = props.entry.stats,
    guardian = props.entry.guardianScaling;
  if (!Number.isInteger(n) || n < 1 || n > 84) return [];
  const growth = (k) => Math.exp(rules[k].K * (n ** rules[k].P - 1));
  const early = guardian ? rules.EarlyBossDamage : rules.EarlyMonsterDamage;
  const earlyMult =
    early.Mult +
    (1 - early.Mult) *
      Math.max(0, Math.min(1, (n - early.FullToLevel) / (early.EndLevel - early.FullToLevel)));
  const damage = (growth('MonsterDamage') * earlyMult) / early.Mult;
  const f = (v) => v.toLocaleString(locale.value, { maximumFractionDigits: 2 });
  const result = [];
  if (!guardian) result.push(['Life|Здоровье', f(s.Life * growth('MonsterLife'))]);
  result.push(
    ['Damage range|Диапазон урона', f(s.DamageMin * damage) + '–' + f(s.DamageMax * damage)],
    [
      'Experience curve, relative to ML 1|Рост опыта относительно ML 1',
      '×' + f(growth('MonsterXp')),
    ],
    ['Armour increase per level|Прирост брони за уровень', '+' + f(rules.MonsterArmourPerLevel)],
    [
      'Resistance increase per level|Прирост сопротивлений за уровень',
      '+' + f(rules.MonsterResistPerLevel) + '%',
    ],
  );
  if (guardian)
    result.push([
      'Guardian life model · reference DPS|Модель здоровья стража · эталонный DPS',
      f(rules.guardianDps.find((r) => r[0] === rl.value)[1]),
    ]);
  return result;
});
</script>
<template>
  <section class="guardian-roll">
    <h3>{{ msg('Level scaling|Рост характеристик') }}</h3>
    <div class="wiki-fields">
      <label
        >{{ msg('Monster level|Уровень монстра')
        }}<input
          type="number"
          min="1"
          max="84"
          v-model.number="level"
          :aria-invalid="!rows.length"
          :aria-describedby="!rows.length ? levelErrorId : undefined"
      /></label>
      <label v-if="entry.guardianScaling"
        >{{ msg('Rupture level|Уровень разлома')
        }}<select v-model.number="rl">
          <option v-for="[value] in rules.guardianDps" :key="value" :value="value">
            {{ value }}
          </option>
        </select></label
      >
    </div>
    <p v-if="!rows.length" :id="levelErrorId" role="status">
      {{ msg('Enter a whole level from 1 to 84.|Введите целый уровень от 1 до 84.') }}
    </p>
    <p v-else>
      {{
        msg(
          'Level-curve estimates from the level-one catalog stats, before encounter and map modifiers.|Оценка по кривым роста и базовым статам первого уровня, до модификаторов встречи и карты.',
        )
      }}
    </p>
    <dl v-if="rows.length" class="wiki-item-facts">
      <div v-for="[name, value] in rows" :key="name">
        <dt>{{ msg(name) }}</dt>
        <dd>{{ value }}</dd>
      </div>
    </dl>
  </section>
</template>

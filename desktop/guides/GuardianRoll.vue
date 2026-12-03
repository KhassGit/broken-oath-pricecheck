<script setup>
import { computed, reactive } from 'vue';
import { locale } from '../locale';
import { guardianRoll } from './guardianRoll.mjs';
const props = defineProps({ items: { type: Array, default: undefined } });
const ru = computed(() => locale.value === 'ru');
const fields = [
  ['hero', 'Hero level', 'Уровень героя', 1, 100],
  ['monster', 'Monster level', 'Уровень монстра', 1, 100],
  ['itemLevel', 'Drop item level', 'Уровень выпадающего предмета', 1, 100],
  ['rarity', 'Effective item rarity, %', 'Итоговая редкость, %', 0],
  [
    'sigilBonus',
    'Guardian red bonus from sigils, %',
    'Бонус печатей к красному дропу стража, %',
    0,
  ],
];
const inputs = reactive({
  hero: 54,
  monster: 54,
  itemLevel: 54,
  rarity: 0,
  sigilBonus: 0,
  favour: false,
});
const valid = (key, min, max) => {
  const value = inputs[key];
  return (
    Number.isFinite(value) &&
    value >= min &&
    (max == null || (Number.isInteger(value) && value <= max))
  );
};
const result = computed(() =>
  fields.every(([key, , , min, max]) => valid(key, min, max))
    ? guardianRoll(props.items, inputs)
    : null,
);
const pct = (n) =>
  n.toLocaleString(ru.value ? 'ru' : 'en', { style: 'percent', maximumFractionDigits: 6 });
</script>
<template>
  <section class="guardian-roll">
    <h2>{{ ru ? 'Именная награда за обычное убийство' : 'Signature reward per ordinary kill' }}</h2>
    <p>
      {{
        ru
          ? 'Обычная карта, глобальный множитель красного дропа ×0,50. Введите действующую редкость с экипировки и карты на момент убийства.'
          : 'Ordinary map, global red rate ×0.50. Enter effective gear and map rarity at the time of the kill.'
      }}
    </p>
    <div class="wiki-fields">
      <label v-for="[key, en, russian, min, max] in fields" :key="key"
        >{{ ru ? russian : en
        }}<input
          type="number"
          v-model.number="inputs[key]"
          :min="min"
          :max="max"
          :step="max == null ? 'any' : 1"
          :aria-invalid="!valid(key, min, max)"
        /><small v-if="!valid(key, min, max)">{{
          max == null
            ? ru
              ? 'Введите число от 0.'
              : 'Enter zero or a positive number.'
            : ru
              ? 'Введите целое число от 1 до 100.'
              : 'Enter a whole number from 1 to 100.'
        }}</small></label
      >
      <label class="wiki-check"
        ><span>Guardian’s Favour ×3</span><input type="checkbox" v-model="inputs.favour"
      /></label>
    </div>
    <template v-if="result"
      ><p>
        <b>{{ ru ? 'Любой именной предмет' : 'Any signature item' }} · {{ pct(result.chance) }}</b>
      </p>
      <div class="wiki-result" v-for="item in result.items" :key="item.id">
        <span>{{ item.name }}</span><strong>{{ pct(item.chance) }}</strong>
      </div></template
    >
    <p v-else>{{ ru ? 'Проверьте значения полей.' : 'Check input values.' }}</p>
  </section>
</template>

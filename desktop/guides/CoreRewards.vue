<script setup>
import { computed, ref } from 'vue';
import { locale } from '../locale';
import rules from './bossRewards.json';
import { coreRoll } from './coreRoll.mjs';
const slots = ref(0);
const rl = ref(200);
const depth = ref(200);
const level = ref(84);
const land = ref('');
const ru = computed(() => locale.value === 'ru');
const rows = computed(() =>
  [rl.value, depth.value, level.value].every((v) => Number.isInteger(v) && v > 0) &&
  depth.value >= rl.value
    ? coreRoll({
        slots: slots.value,
        rl: rl.value,
        depth: depth.value,
        level: level.value,
        land: land.value,
      })
    : null,
);
const pct = (n) => n.toLocaleString(locale.value, { style: 'percent', maximumFractionDigits: 6 });
const branches = computed(() => ({
  jackpot: 'Jackpot',
  primal: 'Primal',
  deep: 'Deep Forged',
  land: ru.value ? 'Зона' : 'Zone',
  chase: 'Chase',
}));
</script>
<template>
  <section class="core-rewards">
    <h3>{{ ru ? 'Уники за одно убийство Ядра' : 'Uniques per Core kill' }}</h3>
    <p>
      {{
        ru
          ? 'Личная награда за убийство стража: шанс получить хотя бы один экземпляр из специальных бросков Ядра. Обычная экипировка стража, расходники и дроп остальных монстров карты считаются отдельно.'
          : 'Personal guardian payout: chance of at least one copy from the dedicated Core rolls. Ordinary guardian gear, consumables and other monsters on the map are outside this table.'
      }}
    </p>
    <p>
      {{
        ru
          ? 'Именные и мировые уники делят категорию Signature / World поровну. Число доступных предметов'
          : 'Signature and world uniques share this category equally. Eligible items'
      }}
      · {{ rules.pools.signature_red.length }}
    </p>
    <div class="controls">
      <label
        >RL <input type="number" min="1" v-model.number="rl" @change="depth = Math.max(depth, rl)"
      /></label>
      <label
        >{{ ru ? 'Эффективный RL для глубины' : 'Effective RL for depth' }}
        <input type="number" :min="rl" v-model.number="depth"
      /></label>
      <label>ilvl <input type="number" min="1" v-model.number="level" /></label>
      <label
        >{{ ru ? 'Целые печати' : 'Intact slots' }}
        <select v-model.number="slots">
          <option v-for="i in 7" :key="i" :value="i - 1">{{ i - 1 }}</option>
        </select></label
      >
      <label
        >{{ ru ? 'Зона' : 'Zone' }}
        <select v-model="land">
          <option value="">{{ ru ? 'Обычное Ядро' : 'Standard Core' }}</option>
          <option value="sundered_sky">Sundered Sky</option>
          <option value="sigil_unmade">Sigil Unmade</option>
        </select></label
      >
    </div>
    <p>
      {{
        ru
          ? 'Пример: без печатей Deep-Forged Band имеет 2% из отдельного броска и 1,4% из джекпота. За бой это 3,372% с учётом того, что оба броска могут сработать вместе.'
          : 'Example: without sigils, Deep-Forged Band has a 2% separate roll and a 1.4% jackpot roll. The combined chance is 3.372%, accounting for both succeeding together.'
      }}
    </p>
    <table v-if="rows">
      <thead>
        <tr>
          <th>{{ ru ? 'Предмет' : 'Item' }}</th>
          <th>{{ ru ? 'Броски' : 'Rolls' }}</th>
          <th>{{ ru ? 'За убийство' : 'Per kill' }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="r in rows" :key="r.id">
          <td>
            {{ r.name
            }}<small v-if="r.id.startsWith('u200_hands_of_the_gemwright_')">{{
              r.id.slice('u200_hands_of_the_gemwright_'.length).replaceAll('_', ' ')
            }}</small>
          </td>
          <td>
            {{
              Object.entries(r.parts)
                .map(([k, p]) => branches[k] + ' ' + pct(p))
                .join(' · ')
            }}
          </td>
          <td>{{ pct(r.chance) }}</td>
        </tr>
      </tbody>
    </table>
    <p v-else>
      {{
        ru
          ? 'Проверьте уровни. Эффективный RL должен быть не ниже RL карты.'
          : 'Check the levels. Effective RL must be at least the map RL.'
      }}
    </p>
  </section>
</template>
<style scoped>
.core-rewards {
  display: grid;
  gap: 0.65rem;
}
.core-rewards h3,
.core-rewards p {
  margin: 0.4rem 0;
}
.controls {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}
.controls input {
  width: 5rem;
}
small {
  display: block;
  opacity: 0.8;
}
th,
td {
  text-align: start;
  padding: 0.4rem 0.6rem;
}
</style>

<script setup>
import { computed } from 'vue';
import { gameEntries } from './gameIndex';
import { locale } from '../locale';
import { translate } from './catalog.mjs';
const props = defineProps({ entry: { type: Object, default: undefined } });
const byName = new Map(gameEntries.filter((e) => e.category === 'bases').map((e) => [e.name, e]));
const original = computed(() => {
  const name = props.entry.name.replace(/^(Core Touched |Ashen )/, '');
  return name === props.entry.name ? null : byName.get(name);
});
const fields = [
  ['DamageMin', 'Damage|Урон|伤害|피해'],
  ['AttacksPerSecond', 'APS|Атак/с|攻速|초당 공격'],
  ['Crit', 'Crit|Крит|暴击|치명타'],
  ['Armour', 'Armour|Броня|护甲|방어도'],
  ['Evasion', 'Evasion|Уклонение|闪避|회피'],
  ['EnergyShield', 'ES|ЭЩ|护盾|보호막'],
  ['Block', 'Block|Блок|格挡|막기'],
  ['Level', 'Lv|Ур.|等级|레벨'],
  ['ReqStr', 'STR|СИЛ|力量|힘'],
  ['ReqDex', 'DEX|ЛОВ|敏捷|민첩'],
  ['ReqInt', 'INT|ИНТ|智力|지능'],
];
function value(stats, k) {
  if (stats?.[k] == null) return '';
  if (k === 'DamageMin' && stats.DamageMax != null) return stats[k] + '–' + stats.DamageMax;
  return stats[k] + (k === 'Crit' ? '%' : '');
}
const comparison = computed(() =>
  original.value
    ? translate('Compared with|Сравнение с|对比|비교', locale.value) + ' ' + original.value.name
    : '',
);
</script>
<template>
  <span class="preview"
    ><span class="specs"
      ><template v-for="[key, title] in fields" :key="key"
        ><span
          v-if="value(entry.stats, key)"
          :class="{ changed: original && value(original.stats, key) !== value(entry.stats, key) }"
          :title="
            original && value(original.stats, key) !== value(entry.stats, key)
              ? comparison + ' · ' + value(original.stats, key) + ' → ' + value(entry.stats, key)
              : undefined
          "
          >{{ translate(title, locale) }} <b>{{ value(entry.stats, key) }}</b></span
        ></template
      ></span
    >
    <span class="imps"
      ><span
        v-for="line in entry.imp"
        :key="line"
        :class="{ changed: original && !original.imp?.includes(line) }"
        >{{ original && !original.imp?.includes(line) ? '✦' : '◆' }} {{ line }}</span
      ><span v-if="!entry.imp?.length">{{
        translate('No implicit modifiers|Без имплиситов|无固定词缀|고정 속성 없음', locale)
      }}</span></span
    ></span
  >
</template>
<style scoped>
.preview {
  display: grid !important;
  gap: 7px;
  margin-top: 7px;
}
.specs {
  display: flex !important;
  flex-wrap: wrap;
  gap: 3px 8px;
}
.specs span {
  white-space: nowrap;
}
.specs b {
  color: #dce7ed;
}
.imps {
  border-top: 1px solid #354955;
  padding-top: 5px;
}
.imps span {
  font-size: 12px;
  line-height: 1.55;
  color: #b1ccdf;
}
.preview .changed,
.preview .changed b {
  color: #f2c98b;
}
</style>

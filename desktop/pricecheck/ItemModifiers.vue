<script setup>
import Numeric from '../vendor/FilterBtnNumeric.vue';
import ModifierText from '../vendor/ItemModifierText.vue';
import { isDamageRange } from './listingFilters.mjs';
import { t } from '../locale';
defineProps({ more: Object, visibleMods: Array, implicitRows: Array });
const enabledImplicits = defineModel('implicits', { type: Array, required: true });
const modQuery = defineModel('query', { type: String });
defineEmits(['expand']);
function toggleImplicit(key) {
  enabledImplicits.value = enabledImplicits.value.includes(key)
    ? enabledImplicits.value.filter((k) => k !== key)
    : [...enabledImplicits.value, key];
}
function toggle(m) {
  const enabled = m.axes.some((a) => !a.disabled);
  for (const a of m.axes) a.disabled = enabled;
}
</script>
<template>
  <input
    v-if="!more.disabled"
    class="search"
    @focus="$emit('expand')"
    v-model="modQuery"
    :placeholder="t('Найти мод')"
  />
  <div
    v-for="[key, line] in implicitRows"
    :key="'implicit:' + key"
    class="mod implicit-mod"
    :class="{ on: enabledImplicits.includes(key) }"
  >
    <button
      class="check"
      role="checkbox"
      :aria-checked="enabledImplicits.includes(key)"
      @click="toggleImplicit(key)"
    >
      <i>{{ enabledImplicits.includes(key) ? '✓' : '' }}</i><span>{{
        line.replace(/^[\s•♦◆·]+/, '')
      }}</span
      ><small class="affixside">{{ t('IMPLICIT') }}</small>
    </button>
  </div>
  <div
    v-for="m in visibleMods"
    :key="m.label"
    class="mod"
    :class="{ on: m.axes.some((a) => !a.disabled) }"
  >
    <button
      class="check"
      role="checkbox"
      :aria-checked="m.axes.some((a) => !a.disabled)"
      :aria-label="m.label"
      @click="toggle(m)"
    >
      <i>{{ m.axes.some((a) => !a.disabled) ? '✓' : '' }}</i><span
        ><ModifierText
          :text="m.label.replace(/\bX\b/g, '#').replace(/\bY\b/g, String(m.vals[1] ?? 'Y'))"
          :roll="m.vals[0]" /></span
      ><small v-if="m.side" class="affixside">{{ t(m.side) }}</small
      ><small
        v-if="m.tier"
        class="rolltier"
        :data-tier="m.tier[0].replace(/^≈/, '')"
        :title="m.tier[1]"
        >{{ m.tier[0] }}</small
      >
    </button>
    <div class="ranges" :title="isDamageRange(m.label) ? t('Average hit damage') : undefined">
      <Numeric v-for="(axis, i) in m.axes" :key="i" :filter="axis" name="" />
    </div>
  </div>
  <p v-if="!visibleMods.length && !implicitRows.length" class="empty">
    {{ t('Нет распознанных строк для фильтрации. Можно выбрать мод вручную.') }}
  </p>
</template>
<style scoped src="./ItemModifiers.css"></style>

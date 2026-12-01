<script setup>
import Numeric from '../vendor/FilterBtnNumeric.vue';
import ModifierText from '../vendor/ItemModifierText.vue';
import { isDamageRange } from './listingFilters.mjs';
import { t } from '../locale';
defineProps({ visibleMods: Array, implicitRows: Array });
const enabledImplicits = defineModel('implicits', { type: Array, required: true });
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
  <div
    v-for="[key, line, origin] in implicitRows"
    :key="'implicit:' + key"
    class="mod implicit-mod"
    :data-origin="origin"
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
      ><small class="affixside">{{ origin || t('IMPLICIT') }}</small>
    </button>
  </div>
  <div
    v-for="m in visibleMods"
    :key="m.label"
    class="mod"
    :data-side="m.side"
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
          :roll="m.vals[0]"
        /><small v-if="m.runeEffects?.length" class="rune-effects">{{
          m.runeEffects.join(' · ')
        }}</small></span
      ><small v-if="m.origin" class="origin-label">{{ m.origin }}</small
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
</template>
<style scoped src="./ItemModifiers.css"></style>

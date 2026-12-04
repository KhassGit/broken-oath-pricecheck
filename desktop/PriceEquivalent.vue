<script setup>
import { inSilver } from './exchange';
import { computed } from 'vue';
import { coinIcon, coinName } from './marketArt';
import { locale, t } from './locale';
const p = defineProps({
  prices: { type: Object, default: undefined },
  book: { type: Object, default: undefined },
  count: { type: Number, default: 1 },
});
function equivalent() {
  const keys = Object.keys(p.prices || {});
  const book = p.book || {};
  const silver = inSilver(p.prices, p.count, book);
  if (silver == null) return null;
  const unit = keys.length === 1 && keys[0] === 'gloomsilver' ? 'rivenstone' : 'gloomsilver';
  const rate = book.rivenstone?.rate;
  if (unit === 'rivenstone' && !rate) return null;
  const value = unit === 'rivenstone' ? silver / rate : silver;
  return {
    unit,
    text: new Intl.NumberFormat(locale.value, { maximumSignificantDigits: 4 }).format(value),
  };
}
const quote = computed(equivalent);
</script>
<template>
  <span v-if="quote" class="equivalent" :title="t('Курс прайсчека')"
    >≈ {{ quote.text }}
    <img :src="coinIcon(quote.unit)" :alt="coinName(quote.unit)" :title="coinName(quote.unit)"
  /></span>
</template>
<style scoped>
.equivalent {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  white-space: nowrap;
  font-size: 11px;
  color: #b6c6d4;
  font-variant-numeric: tabular-nums;
}
.equivalent img {
  width: 15px;
  height: 15px;
  object-fit: contain;
}
</style>

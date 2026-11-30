<script setup>
import { inSilver } from './exchange';
import { computed } from 'vue';
import { coinIcon, coinName } from './marketArt';
import { locale, t } from './locale';
const p = defineProps({ prices: Object, book: Object, count: { type: Number, default: 1 } });
function equivalent(statistical) {
  const keys = Object.keys(p.prices || {});
  const book = p.book ?? { rivenstone: { rate: 60 } };
  const silver = inSilver(p.prices, p.count, book, statistical);
  if (silver == null) return null;
  const unit = keys.length === 1 && keys[0] === 'gloomsilver' ? 'rivenstone' : 'gloomsilver';
  const rate = statistical ? book.rivenstone?.rate : 60;
  if (unit === 'rivenstone' && !rate) return null;
  const value = unit === 'rivenstone' ? silver / rate : silver;
  return {
    unit,
    text: new Intl.NumberFormat(locale.value, { maximumSignificantDigits: 4 }).format(value),
  };
}
const quote = computed(() => equivalent(false));
const market = computed(() => p.book && equivalent(true));
</script>
<template>
  <span
    v-if="quote"
    class="equivalent"
    :title="p.book ? t('Курс прайсчека') : '1 Rivenstone = 60 Gloomsilver'"
    >≈ {{ quote.text }}
    <img :src="coinIcon(quote.unit)" :alt="coinName(quote.unit)" :title="coinName(quote.unit)"
  /></span>
  <span v-if="market && market.text !== quote?.text" class="equivalent" :title="t('По рынку')"
    >{{ t('По рынку') }} ≈ {{ market.text }}
    <img :title="coinName(market.unit)" :src="coinIcon(market.unit)" :alt="coinName(market.unit)"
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

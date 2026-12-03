<script setup>
import { computed, ref } from 'vue';
import { coinIcon, coinName } from '../marketArt';
import { inSilver } from '../exchange';
import { locale, t } from '../locale';

const props = defineProps({ row: Array, exchange: Object });
const quote = computed(() => {
  const [, , , , unit, amount] = props.row;
  const rate = props.exchange?.rivenstone?.rate;
  const silver = inSilver({ [unit]: amount }, 1, props.exchange);
  if (unit !== 'rivenstone' && Number.isFinite(rate) && rate > 0 && silver >= rate)
    return { unit: 'rivenstone', amount: silver / rate, converted: true };
  return { unit, amount, converted: false };
});
const failedIcon = ref(null);
const icon = computed(() => coinIcon(quote.value.unit));
const format = (n) =>
  new Intl.NumberFormat(locale.value, { maximumSignificantDigits: 4 }).format(n);
</script>
<template>
  <span class="median"
    >{{ t('Медиана') }} ·
    <span class="amount" :title="format(row[5]) + ' ' + coinName(row[4])">
      {{ quote.converted ? '≈ ' : '' }}{{ format(quote.amount) }}
      <img
        v-if="icon && failedIcon !== icon"
        :src="icon"
        @error="failedIcon = $event.currentTarget.getAttribute('src')"
        :alt="coinName(quote.unit)"
        :title="coinName(quote.unit)"
      />
      <template v-else>{{ coinName(quote.unit) }}</template>
    </span>
    <template v-if="!row[1]"> · {{ t(row[2]) }}</template>
  </span>
</template>
<style scoped>
.median .amount {
  display: inline-flex;
  gap: 0.25em;
  align-items: center;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
.median .amount img {
  width: 15px;
  height: 15px;
  object-fit: contain;
}
</style>

<script setup>
import { computed } from 'vue';
import { locale } from './locale';
import { coinIcon } from './marketArt';
const props = defineProps({
  estimate: { type: Object, default: undefined },
  rate: { type: Number, default: undefined },
  riven: { type: Number, default: undefined },
});
const amount = computed(() => props.riven ?? props.estimate?.price ?? props.estimate?.approx);
const converted = computed(
  () => Number.isFinite(props.rate) && props.rate > 0 && amount.value >= props.rate,
);
const formatted = computed(() =>
  new Intl.NumberFormat(locale.value, { maximumSignificantDigits: 4 }).format(
    props.riven == null && converted.value ? amount.value / props.rate : amount.value,
  ),
);
</script>
<template>
  <small
    class="slot-price"
    :title="
      amount == null
        ? locale === 'ru'
          ? 'Нет оценки'
          : 'No valuation'
        : amount + (riven != null ? ' Rivenstone' : ' Gloomsilver')
    "
    ><template v-if="amount != null"
      >{{ estimate?.price == null ? '≈ ' : '' }}{{ formatted }}
      <img
        :src="coinIcon(riven != null || converted ? 'rivenstone' : 'gloomsilver')"
        :alt="riven != null || converted ? 'Rivenstone' : 'Gloomsilver'" /></template
    ><template v-else>—</template></small
  >
</template>
<style scoped>
.slot-price {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  white-space: nowrap;
  color: #a6dacb;
  font-variant-numeric: tabular-nums;
}
.slot-price img {
  width: 15px !important;
  height: 15px !important;
  object-fit: contain;
}
</style>

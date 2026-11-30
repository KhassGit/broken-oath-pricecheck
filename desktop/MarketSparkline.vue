<script setup>
import { computed, ref } from 'vue';
const props = defineProps(['points', 'end', 'days', 'currency', 'locale']);
const selected = ref(null);
const chart = computed(() => {
  const values = props.points.map(([, price]) => price);
  const low = Math.min(...values),
    high = Math.max(...values);
  return props.points.map(([day, price]) => ({
    day,
    price,
    x: 2 + 96 * (1 - (props.end - day) / props.days),
    y: high === low ? 12 : 22 - (20 * (price - low)) / (high - low),
  }));
});
const path = computed(() =>
  chart.value
    .map((p, i, all) => (i && p.day - all[i - 1].day < 2 ? 'L' : 'M') + p.x + ' ' + p.y)
    .join(' '),
);
const active = computed(() => chart.value[selected.value]);
function move(event) {
  const box = event.currentTarget.getBoundingClientRect();
  const x = (100 * (event.clientX - box.left)) / box.width;
  selected.value = chart.value.reduce(
    (best, p, i, a) => (Math.abs(p.x - x) < Math.abs(a[best].x - x) ? i : best),
    0,
  );
}
</script>
<template>
  <span class="spark" @pointerleave="selected = null">
    <svg viewBox="0 0 100 24" preserveAspectRatio="none" @pointermove="move" @pointerenter="move">
      <path :d="path" fill="none" stroke="#77cfac" stroke-width="2" />
      <circle v-for="p in chart" :key="p.day" :cx="p.x" :cy="p.y" r="1.5" fill="#77cfac" />
      <circle v-if="active" :cx="active.x" :cy="active.y" r="3" fill="white" />
    </svg>
    <span v-if="active" class="readout" role="tooltip"
      >{{
        new Date(Math.round(active.day * 86400000)).toISOString().slice(0, 16).replace('T', ' ')
      }}
      UTC · {{ active.price.toLocaleString(locale, { maximumFractionDigits: 4 }) }}
      {{ currency }}</span
    >
  </span>
</template>
<style scoped>
.spark {
  display: inline-block;
  position: relative;
  vertical-align: middle;
}
svg {
  display: block;
  width: 78px;
  height: 24px;
  cursor: crosshair;
}
.readout {
  position: absolute;
  right: 0;
  bottom: 100%;
  pointer-events: none;
  z-index: 5;
  white-space: nowrap;
  padding: 5px 8px;
  border: 1px solid #53677a;
  border-radius: 4px;
  background: #172130;
  color: #f0f3f5;
}
</style>

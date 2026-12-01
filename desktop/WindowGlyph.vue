<script setup>
defineProps({ close: Boolean });
</script>
<template>
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.8"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <path v-if="close" d="m6 6 12 12M18 6 6 18" />
    <g v-else>
      <path
        d="m9.5 3-.6 2.1-1.6.9-2.1-.5-2 3.5 1.5 1.6v2.8L3.2 15l2 3.5 2.1-.5 1.6.9.6 2.1h5l.6-2.1 1.6-.9 2.1.5 2-3.5-1.5-1.6v-2.8l1.5-1.6-2-3.5-2.1.5-1.6-.9-.6-2.1z"
      />
      <circle cx="12" cy="12" r="3" />
    </g>
  </svg>
</template>
<style scoped>
svg {
  display: block;
  flex: none;
  pointer-events: none;
}
</style>

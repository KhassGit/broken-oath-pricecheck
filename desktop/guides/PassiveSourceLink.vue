<script setup>
import { translate } from './catalog.mjs';
import { locale } from '../locale';

defineProps({
  name: { type: String, required: true },
  targets: { type: Array, required: true },
});
defineEmits(['open']);
</script>

<template>
  <button
    v-if="targets.length === 1"
    type="button"
    class="passive-source-link"
    :data-passive-target="targets[0].id"
    @click="$emit('open', targets[0])"
  >
    {{ translate(name, locale) }} ›
  </button>
  <details v-else-if="targets.length > 1" class="passive-source-variants">
    <summary>{{ translate(name, locale) }} ({{ targets.length }})</summary>
    <ul>
      <li v-for="target in targets" :key="target.passiveNodeId">
        <button
          type="button"
          class="passive-source-link"
          :data-passive-target="'passive-' + target.passiveNodeId"
          @click="$emit('open', target)"
        >
          {{ target.passiveNodeId }} ›
        </button>
      </li>
    </ul>
  </details>
  <span v-else>{{ translate(name, locale) }}</span>
</template>

<style scoped>
.passive-source-link,
.passive-source-variants summary {
  color: #a6e2d2;
  cursor: pointer;
  text-align: start;
}
.passive-source-link {
  padding: 0;
  border: 0;
  background: transparent;
  font: inherit;
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 3px;
}
.passive-source-link:focus-visible,
.passive-source-variants summary:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: 2px;
}
.passive-source-variants ul {
  padding-inline-start: 1.15em;
}
</style>

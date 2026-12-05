<script setup>
import CraftKeywords from './CraftKeywords.vue';
import { translate } from './catalog.mjs';
import { locale } from '../locale';

defineProps({
  entries: { type: Array, required: true },
  current: { type: Object, required: true },
});
defineEmits(['read']);
const msg = (text) => translate(text, locale.value);
</script>

<template>
  <ul class="drop-source-lines" role="list">
    <li v-for="entry in entries" :key="entry.label">
      <div>
        <CraftKeywords :text="msg(entry.label)" :current="current" @read="$emit('read', $event)" />
      </div>
      <small v-if="entry.detail">{{ msg(entry.detail) }}</small>
      <small v-if="entry.note">{{ msg(entry.note) }}</small>
    </li>
  </ul>
</template>

<style scoped>
.drop-source-lines {
  display: grid;
  gap: 7px;
  margin: 0;
  padding: 0;
  list-style: none;
  text-align: start;
}
.drop-source-lines small {
  display: block;
  line-height: 1.35;
  color: #b6c8cf;
}
.drop-source-lines :deep(.keyword) {
  max-inline-size: 100%;
  text-align: start;
}
</style>
